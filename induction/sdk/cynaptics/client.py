"""Python client for the Cynaptics induction challenge. Same server, same rules as /induction.

Identity is your institute email and a username, as on the website. Nothing is stored on your
machine except those two, in ~/.cynaptics/identity.json. The report of a run is returned once
and is not saved anywhere."""
import hashlib
import io
import json
import os
import re
import shutil
import tempfile
import time
from contextlib import contextmanager
from pathlib import Path
from zipfile import BadZipFile, ZipFile, ZipInfo

import httpx

from . import _defaults

MB = 1024**2
LIMIT_MB = 300
EMAIL = re.compile(r"^[^@\s]+@iiti\.ac\.in$")
USERNAME = re.compile(r"^[A-Za-z0-9_]{3,24}$")
SKIP = {".git", "__MACOSX", "__pycache__", ".ipynb_checkpoints", ".DS_Store", "Thumbs.db", ".venv", "venv",
        "node_modules", ".pytest_cache", ".ssh", ".cynaptics"}


class Error(Exception):
    def __init__(self, message, status=None):
        super().__init__(message)
        self.status = status


def _exclude(name):
    n = name.lower()
    return name in SKIP or n.startswith((".env", "credentials.", "client_secret", "service-account", "service_account")) \
        or n.endswith((".pem", ".key", ".pyc"))


def sha256(path):
    h = hashlib.sha256()
    with Path(path).open("rb") as f:
        for block in iter(lambda: f.read(MB), b""):
            h.update(block)
    return h.hexdigest()


@contextmanager
def archive(source):
    """A ZIP of the folder (skipping secrets, venvs and caches), or the ZIP itself."""
    try:
        source = Path(source).resolve(strict=True)
    except FileNotFoundError:
        raise Error(f"No folder or ZIP at {source}") from None
    with tempfile.TemporaryDirectory() as folder:
        target = Path(folder) / "submission.zip"
        if source.is_file():
            shutil.copyfile(source, target)
        else:
            with ZipFile(target, "w") as z:
                for here, dirs, files in os.walk(source):
                    dirs[:] = sorted(d for d in dirs if not _exclude(d) and not (Path(here) / d).is_symlink()
                                     and not (Path(here) / d / "pyvenv.cfg").exists())
                    for name in sorted(files):
                        p = Path(here) / name
                        if _exclude(name):
                            continue
                        if p.is_symlink() or not p.is_file():
                            raise Error("Unsupported file " + name)
                        # Fixed headers: the same folder always gives the same bytes and SHA-256.
                        info = ZipInfo(p.relative_to(source).as_posix())
                        info.create_system = 3
                        with p.open("rb") as src, z.open(info, "w") as out:
                            shutil.copyfileobj(src, out, MB)
        yield target


def check(path):
    """The server's own validator, run locally. Returns a list of warnings."""
    size = path.stat().st_size
    if size > LIMIT_MB * MB:
        raise Error(f"ZIP is {size / MB:.2f} MB. The limit is {LIMIT_MB} MB.")
    from .validation import extract
    try:
        with tempfile.TemporaryDirectory() as tmp:
            _, warnings = extract(path, Path(tmp) / "checked")
    except (ValueError, SyntaxError, BadZipFile, RuntimeError) as exc:
        raise Error(str(exc)) from None
    except Exception as exc:  # jsonschema / yaml errors from the manifest
        raise Error("manifest.yaml: " + getattr(exc, "message", str(exc))) from None
    return warnings


class Client:
    def __init__(self, url=None, *, site=None, state=None, http=None):
        self.url = (url or os.getenv("CYNAPTICS_URL") or _defaults.URL).rstrip("/").removesuffix("/api/v1")
        self.site = (site or os.getenv("CYNAPTICS_SITE") or _defaults.SITE).rstrip("/")
        self.state = Path(state or os.getenv("CYNAPTICS_STATE") or Path.home() / ".cynaptics")
        self.http = http or httpx.Client(timeout=httpx.Timeout(30, read=120), follow_redirects=True)

    # ---- hooks the CLI overrides for progress display
    def _uploaded(self, sent, total):
        pass

    def _stage(self, job):
        pass

    # ---- identity
    @property
    def _file(self):
        return self.state / "identity.json"

    def identity(self):
        try:
            return json.loads(self._file.read_text())
        except (OSError, ValueError):
            return None

    def login(self, email, username):
        email, username = email.strip().lower(), username.strip()
        if not EMAIL.match(email):
            raise Error("Use your @iiti.ac.in email.")
        if not USERNAME.match(username):
            raise Error("Username: 3 to 24 letters, digits or _.")
        self.state.mkdir(parents=True, exist_ok=True)
        self._file.write_text(json.dumps({"email": email, "username": username}))
        return {"email": email, "username": username}

    def logout(self):
        self._file.unlink(missing_ok=True)

    def _who(self):
        who = self.identity()
        if not who:
            raise Error("Set your email and username first: cynaptics login")
        return who

    # ---- server
    def _api(self, path, method="GET", **kwargs):
        if not self.url:
            raise Error("No evaluation server set. Use --url or CYNAPTICS_URL.")
        try:
            r = self.http.request(method, self.url + "/api/v1" + path, **kwargs)
        except httpx.HTTPError:
            raise Error("Could not reach the evaluation server. Try again in a minute.") from None
        try:
            body = r.json()
        except ValueError:
            body = None
        if r.status_code >= 400:
            detail = body.get("detail") if isinstance(body, dict) else None
            raise Error(detail if isinstance(detail, str) else f"Request failed ({r.status_code}).", r.status_code)
        return body

    def health(self):
        return self._api("/health")

    def me(self):
        who = self._who()
        return {**self._api("/status", "POST", json={"email": who["email"]}), "email": who["email"],
                "chosen_username": who["username"]}

    def history(self):
        return self.me()["history"]

    def leaderboard(self, top=None):
        r = self.http.post(_defaults.SUPABASE_URL + "/rest/v1/rpc/induction_public_leaderboard",
                           headers={"apikey": _defaults.SUPABASE_KEY, "Content-Type": "application/json"}, content="{}")
        if r.status_code >= 400:
            raise Error("The leaderboard is unavailable right now.")
        data = r.json() or {"board": [], "frozen": False, "revealed": False}
        if top:
            data["board"] = data["board"][:top]
        return data

    def init(self, path="./cynaptics-starter"):
        dest = Path(path)
        if dest.exists() and any(dest.iterdir()):
            raise Error(f"{dest} is not empty. Choose another folder.")
        r = self.http.get(self.site + "/induction/starter_kit.zip")
        if r.status_code != 200:
            raise Error("Could not download the starter kit.")
        dest.mkdir(parents=True, exist_ok=True)
        with ZipFile(io.BytesIO(r.content)) as z:
            for item in z.infolist():
                parts = item.filename.replace("\\", "/").split("/")
                if any(p in ("..", "") for p in parts[:-1]) or item.filename.startswith("/") or ":" in item.filename:
                    raise Error("Unsafe starter kit entry.")
            z.extractall(dest)
        return dest.resolve()

    def validate(self, path="./submission"):
        with archive(path) as z:
            return {"valid": True, "size_bytes": z.stat().st_size, "sha256": sha256(z), "warnings": check(z)}

    def submit(self, path="./submission", watch=True):
        """Checks, uploads and (with watch) follows the run. Returns the job, with its report when done."""
        who = self._who()
        with archive(path) as z:
            check(z)
            size, digest = z.stat().st_size, sha256(z)
            job = self._api("/uploads", "POST", json={"email": who["email"], "username": who["username"], "sha": digest, "size": size})
            with z.open("rb") as f:
                for n, start in enumerate(range(0, size, job["chunk"])):
                    self._uploaded(start, size)
                    self._api(f"/uploads/{job['id']}/{n}", "POST", content=f.read(job["chunk"]),
                              headers={"Content-Type": "application/octet-stream"})
            self._uploaded(size, size)
            self._api(f"/uploads/{job['id']}/complete", "POST")
        result = {"id": job["id"], "sha": digest, "stage": "Queued", "done": False}
        return self.status(job["id"], watch=True) if watch else result

    def status(self, job_id, watch=False):
        while True:
            job = {"id": job_id, **self._api(f"/jobs/{job_id}")}
            self._stage(job)
            if job["done"] or not watch:
                return job
            time.sleep(2.5)
