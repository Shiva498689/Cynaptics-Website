"""The induction backend on Modal: nothing runs until someone uses it.

    cd induction
    modal deploy modal_app.py                       # T4 GPU for evaluations
    CYNAPTICS_GPU=none modal deploy modal_app.py    # CPU only (e.g. before billing is set up)

* `web` is the small API the website and the CLI talk to. It wakes on a request and goes back
  to sleep after a minute without one.
* Each submitted ZIP starts one `evaluate` container: it checks the ZIP, installs the
  submission's requirements.txt, runs the harness on the hidden test set, scores it, saves
  the scores in Supabase and exits.
* Upload pieces wait in the `cynaptics-uploads` Volume and are deleted when the run ends. Job
  progress and the one-time report sit in the `cynaptics-jobs` Dict for an hour at most.
* The hidden test set lives in the `cynaptics-dataset` Volume, with a dataset.json beside it.
* Secrets come from the Modal Secret `cynaptics-induction`: SUPABASE_SECRET_KEY, SPLIT_SEED,
  ADMIN_KEY, OWNER_KEY (and CYNAPTICS_TEST_OPEN=1 for rehearsals only).
"""
import os
from pathlib import Path

import modal

HERE = Path(__file__).resolve().parent
GPU = os.getenv("CYNAPTICS_GPU", "T4")
GPU = None if GPU.lower() in ("", "none", "cpu") else GPU

image = (
    modal.Image.debian_slim(python_version="3.11")
    .pip_install("torch==2.5.1", "torchvision==0.20.1", index_url="https://download.pytorch.org/whl/cu121")
    .pip_install_from_requirements(str(HERE / "requirements.txt"))
    .add_local_dir(str(HERE), "/root/induction",
                   ignore=["**/__pycache__/**", "sdk/**", "tests/**", ".env", "modal_app.py"])
)
app = modal.App("cynaptics-induction", image=image)
secret = modal.Secret.from_name("cynaptics-induction")
uploads = modal.Volume.from_name("cynaptics-uploads", create_if_missing=True)
dataset = modal.Volume.from_name("cynaptics-dataset", create_if_missing=True)
job_dict = modal.Dict.from_name("cynaptics-jobs", create_if_missing=True)

UPLOADS, DATASET = "/uploads", "/dataset"
volumes = {UPLOADS: uploads, DATASET: dataset.read_only()}


def setup():
    import sys
    os.chdir("/root/induction")
    sys.path.insert(0, "/root/induction")
    from server.config import use_dataset_folder
    use_dataset_folder(DATASET)


class DictJobs:
    """Job progress shared by the web and evaluation containers."""

    def get(self, job_id):
        return job_dict.get(job_id)

    def put(self, job):
        job_dict[job["id"]] = dict(job)

    def pop(self, job_id):
        job_dict.pop(job_id, None)

    def all(self):
        return [job for _, job in job_dict.items()]


@app.function(secrets=[secret], volumes=volumes, gpu=GPU, cpu=4, memory=16384, timeout=1800,
              max_containers=4, retries=0, scaledown_window=2)
def evaluate(job_id: str):
    setup()
    from server.app import work_job
    jobs = DictJobs()
    uploads.reload()
    import shutil
    job = jobs.get(job_id)
    if not job or job["stage"] != "Queued":
        return
    # Work on the container's own disk; the upload pieces leave the Volume straight away.
    shared = Path(job["work"])
    local = Path("/tmp/jobs") / job_id
    shutil.copytree(shared, local)
    shutil.rmtree(shared, ignore_errors=True)
    uploads.commit()
    job["work"] = str(local)
    work_job(job, jobs)


@app.function(secrets=[secret], volumes=volumes, cpu=1, memory=1024, timeout=600, max_containers=1, scaledown_window=60)
@modal.concurrent(max_inputs=20)
@modal.asgi_app()
def web():
    setup()
    from server.app import make_api
    return make_api(DictJobs(), launch=lambda job: evaluate.spawn(job["id"]), work_root=Path(UPLOADS) / "jobs",
                    saved=uploads.commit, refresh=uploads.reload)
