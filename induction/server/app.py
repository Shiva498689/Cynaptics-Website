"""Cynaptics induction evaluation server.

Two ways to run the same code:
  * on Modal:      cd induction && modal deploy modal_app.py   (wakes only when used)
  * on a GPU VM:   cd induction && uvicorn server.app:api --host 0.0.0.0 --port 8000

The website reads the leaderboard straight from Supabase. This server only takes submissions,
runs them and records their scores."""
import hmac
import os
import re
import tempfile
import threading
import time
import uuid
from concurrent.futures import ThreadPoolExecutor
from functools import lru_cache
from pathlib import Path

from fastapi import FastAPI, HTTPException, Request
from fastapi.concurrency import run_in_threadpool
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field

from . import runner
from .config import CHUNK, DAY, LIMIT, config, dataset_ready, open_now, role
from .storage import ConcurrentUpdate, Storage, UsernameTaken

EMAIL = r"^[^@\s]+@iiti\.ac\.in$"
USERNAME = r"^[A-Za-z0-9_]{3,24}$"
REPORT_TTL = 3600


@lru_cache
def storage():
    return Storage(config["supabase_url"])


class Who(BaseModel):
    email: str = Field(pattern=EMAIL, max_length=120)


class Start(Who):
    username: str = Field(pattern=USERNAME)
    sha: str = Field(pattern="^[a-f0-9]{64}$")
    size: int = Field(gt=0, le=300 * 1024**2, strict=True)


class Admin(Who):
    key: str = Field(max_length=200)
    action: str


class MemoryJobs:
    """Jobs of a single server process. A finished job keeps its report for an hour so the page
    that submitted it can fetch it; nothing else keeps it."""

    def __init__(self):
        self.jobs, self.lock = {}, threading.Lock()

    def get(self, job_id):
        with self.lock:
            job = self.jobs.get(job_id)
            return dict(job) if job else None

    def put(self, job):
        with self.lock:
            self.jobs[job["id"]] = dict(job)

    def pop(self, job_id):
        with self.lock:
            self.jobs.pop(job_id, None)

    def all(self):
        with self.lock:
            return [dict(j) for j in self.jobs.values()]


def used(results, now):
    return sum(r["time"] > now - DAY and not r.get("refunded") for r in results)


def leaderboard():
    state = storage().controls()
    return state["board"] if state["frozen"] else storage().leaderboard(state["revealed"])


def active_for(jobs, email):
    return next((j for j in jobs.all() if j["email"] == email and not j.get("done")), None)


def sweep(jobs):
    now = time.time()
    for job in jobs.all():
        stale = job.get("done") and job["finished"] < now - REPORT_TTL
        abandoned = job["stage"] == "Receiving ZIP" and job["time"] < now - 900
        stuck = not job.get("done") and job["time"] < now - 3 * 3600
        if stale or abandoned or stuck:
            jobs.pop(job["id"])
            runner.cleanup(Path(job["work"]))


def work_job(job, jobs, after=lambda: None):
    """Runs one queued job to the end and records the result in Supabase."""
    email = job["email"]
    row = {"id": job["id"], "sha": job["sha"], "time": job["time"]}

    def stage(name):
        job["stage"] = name
        jobs.put(job)
        print(f"[{time.strftime('%H:%M:%S')}] job {job['id'][:8]} -> {name}", flush=True)

    try:
        public, private = runner.evaluate(Path(job["work"]), job["count"], job["sha"], stage)
        row.update(public=[public["accuracy"], public["macro_f1"]], private=[private["accuracy"], private["macro_f1"]])
        job["report"] = public
    except runner.UserError as exc:
        row["error"] = job["error"] = str(exc)
    except Exception as exc:
        print("Evaluation", job["id"], type(exc).__name__, exc, flush=True)
        row.update(error="Platform error. This attempt was not counted.", refunded=True)
        job["error"] = row["error"]
    finally:
        runner.cleanup(Path(job["work"]))
        after()

    def record(state):
        state["results"].append(row)
        return True

    try:
        storage().update_user(email, record)
    except Exception as exc:
        print("Could not record", job["id"], exc, flush=True)
    job.update(done=True, stage="Done", finished=time.time())
    jobs.put(job)
    print(f"[{time.strftime('%H:%M:%S')}] job {job['id'][:8]} finished:",
          job["error"].splitlines()[0] if job.get("error") else f"accuracy={row['public'][0]:.4f} f1={row['public'][1]:.4f}", flush=True)


def make_api(jobs, launch, work_root: Path, saved=lambda: None, refresh=lambda: None):
    """jobs: where job progress lives; launch(job): start its evaluation; saved(): called after
    an upload piece is written; refresh(): called before upload pieces are read back."""
    api = FastAPI(docs_url=None, redoc_url=None, openapi_url=None)
    api.add_middleware(CORSMiddleware, allow_origins=config["origins"],
                       allow_origin_regex=config.get("origin_regex") or None, allow_methods=["GET", "POST"],
                       allow_headers=["Content-Type"])
    root = "/api/v1"

    @api.exception_handler(ConcurrentUpdate)
    async def busy(request, exc):
        return JSONResponse(status_code=409, content={"detail": "Another request updated this account. Try again."})

    def require(ok, detail, code=409):
        if not ok:
            raise HTTPException(code, detail)

    @api.get(root + "/health")
    def health():
        state = storage().controls()
        return {"ok": True, "open": open_now(state) and dataset_ready(), "dataset": dataset_ready()}

    @api.post(root + "/status")
    def status(body: Who):
        email = body.email.strip().lower()
        user = storage().user(email) or {}
        results = user.get("state", {}).get("results", [])
        history = [{"id": r["id"], "sha": r["sha"], "time": r["time"], "error": r.get("error"),
                    "accuracy": r["public"][0] if "public" in r else None,
                    "f1": r["public"][1] if "public" in r else None} for r in reversed(results)]
        job = active_for(jobs, email)
        return {"username": user.get("username"), "history": history, "remaining": max(0, LIMIT - used(results, time.time())),
                "active": job and {"id": job["id"], "stage": job["stage"]},
                "open": open_now(storage().controls()) and dataset_ready()}

    @api.post(root + "/uploads")
    def start(body: Start):
        sweep(jobs)
        email = body.email.strip().lower()
        require(role(email) == "student", "Organiser accounts cannot submit.", 403)
        require(open_now(storage().controls()) and dataset_ready(), "Submissions are closed.", 403)
        db = storage()
        user = db.user(email, "username")
        if user is None:
            try:
                db.create_user(email, body.username)
            except UsernameTaken:
                raise HTTPException(409, "That username is taken. Try another.")
            user = db.user(email, "username")
        require(user and user["username"].lower() == body.username.lower(),
                f"This email is registered as {user['username'] if user else 'another user'}. Use that username.")
        require(not active_for(jobs, email), "A submission is already in progress.")
        now = int(time.time())
        results = (db.user(email, "state") or {}).get("state", {"results": []})["results"]
        require(not any(r["sha"] == body.sha and "public" in r for r in results), "This exact ZIP was already scored.")
        require(used(results, now) < LIMIT, "Daily limit reached. Try again later.")
        job_id = uuid.uuid4().hex
        work = work_root / job_id
        work.mkdir(parents=True)
        jobs.put(dict(id=job_id, email=email, sha=body.sha, size=body.size, time=now, stage="Receiving ZIP",
                      count=(body.size + CHUNK - 1) // CHUNK, work=str(work)))
        saved()
        return {"id": job_id, "chunk": CHUNK}

    def current(job_id):
        job = jobs.get(job_id) if re.fullmatch("[a-f0-9]{32}", job_id) else None
        require(job, "Upload expired. Start again.", 404)
        return job

    @api.post(root + "/uploads/{job_id}/complete")
    def complete(job_id: str):
        job = current(job_id)
        if job["stage"] != "Receiving ZIP":
            return {"id": job_id}
        refresh()
        work = Path(job["work"])
        sizes = [min(CHUNK, job["size"] - n * CHUNK) for n in range(job["count"])]
        require(all((work / f"part{n}").is_file() and (work / f"part{n}").stat().st_size == s for n, s in enumerate(sizes)),
                "Incomplete upload.")
        job["stage"] = "Queued"
        jobs.put(job)
        try:
            launch(job)
        except Exception as exc:
            print("Could not queue", job_id, exc, flush=True)
            jobs.pop(job_id)
            runner.cleanup(work)
            raise HTTPException(503, "Could not queue the submission. Try again.")
        return {"id": job_id}

    @api.post(root + "/uploads/{job_id}/{n}")
    async def chunk(job_id: str, n: int, request: Request):
        job = await run_in_threadpool(current, job_id)
        require(job["stage"] == "Receiving ZIP" and 0 <= n < job["count"], "Invalid chunk.", 400)
        size = min(CHUNK, job["size"] - n * CHUNK)
        buf = bytearray()
        async for block in request.stream():
            require(len(buf) + len(block) <= size, "Chunk too large.", 413)
            buf.extend(block)
        require(len(buf) == size, "Incomplete chunk.", 400)

        def write():
            (Path(job["work"]) / f"part{n}").write_bytes(bytes(buf))
            saved()

        await run_in_threadpool(write)
        return {"ok": True}

    @api.get(root + "/jobs/{job_id}")
    def poll(job_id: str):
        job = current(job_id)
        return {"stage": job["stage"], "done": bool(job.get("done")), "report": job.get("report"),
                "error": job.get("error"), "sha": job["sha"]}

    @api.post(root + "/admin")
    def admin(body: Admin):
        email = body.email.strip().lower()
        who = role(email)
        secret = os.getenv("OWNER_KEY" if who == "super_admin" else "ADMIN_KEY", "")
        require(who != "student" and secret and hmac.compare_digest(body.key, secret), "Not found", 404)
        action = body.action
        if action == "status":
            pass
        elif action in ("pause", "resume"):
            storage().update_controls({"paused": action == "pause"})
        elif action == "freeze":
            storage().update_controls({"frozen": True, "board": leaderboard()})
        elif action == "unfreeze":
            storage().update_controls({"frozen": False, "board": []})
        elif action == "reveal":
            require(who == "super_admin" and time.time() >= config["end"], "Only the owner can reveal after closing.", 403)
            storage().update_controls({"revealed": True, "frozen": False, "board": []})
        else:
            raise HTTPException(400, "Unknown action")
        state = storage().controls()
        running = sum(not j.get("done") and j["stage"] != "Receiving ZIP" for j in jobs.all())
        return {"role": who, "owner": who == "super_admin", "ended": time.time() >= config["end"],
                "paused": state["paused"], "frozen": state["frozen"], "revealed": state["revealed"],
                "users": storage().counts()["users"], "active": running, "dataset": dataset_ready(),
                "registration_open": config.get("registration_open", False)}

    return api


# ---- the single-machine (GPU VM) setup: jobs in memory, one evaluation at a time
jobs = MemoryJobs()
gpu = ThreadPoolExecutor(max_workers=1)
api = make_api(jobs, lambda job: gpu.submit(work_job, job, jobs),
               Path(os.getenv("WORK_DIR", tempfile.gettempdir())) / "cynaptics-jobs")
