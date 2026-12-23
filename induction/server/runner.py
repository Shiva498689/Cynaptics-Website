"""Runs one submission: validate, install its requirements, run it on the GPU, score it.

The ZIP, the extracted files, the virtual environment and the raw predictions live in a
temporary work folder that is deleted when the run ends. Run this server on a disposable VM
with no other secrets on it: submitted code runs as the server's user."""
import json
import os
import shutil
import subprocess
import sys
import time
from pathlib import Path

from evaluator.metrics import read_labels

from .check import prepare
from .config import ROOT, config, data_path
from .scoring import score

HARNESS = ROOT / "starter_kit" / "local_harness.py"


class UserError(Exception):
    """The submission's fault: it uses up an attempt."""


def plain_env(**extra):
    keep = ("PATH", "SYSTEMROOT", "TEMP", "TMP", "HOME", "USERPROFILE", "LANG", "HIP_VISIBLE_DEVICES",
            "CUDA_VISIBLE_DEVICES", "ROCR_VISIBLE_DEVICES", "HSA_OVERRIDE_GFX_VERSION", "LD_LIBRARY_PATH")
    env = {k: os.environ[k] for k in keep if k in os.environ}
    env.update(extra)
    return env


def run(cmd, timeout, failure, **kwargs):
    try:
        proc = subprocess.run(cmd, timeout=timeout, capture_output=True, **kwargs)
    except subprocess.TimeoutExpired:
        raise UserError(failure + " (time limit reached)")
    if proc.returncode != 0:
        tail = proc.stderr.decode("utf8", "replace").strip().splitlines()[-3:]
        raise UserError(failure + ("\n" + "\n".join(tail) if tail else ""))
    return proc


def venv_python(venv: Path):
    return venv / ("Scripts/python.exe" if os.name == "nt" else "bin/python")


def device(python):
    if config.get("device", "auto") != "auto":
        return config["device"]
    probe = subprocess.run([str(python), "-c", "import torch;print('cuda' if torch.cuda.is_available() else 'cpu')"],
                           capture_output=True, text=True, timeout=120, env=plain_env())
    return probe.stdout.strip() or "cpu"


def checked_suite():
    images, truth = data_path(config["images"]), data_path(config["truth"])
    ids = read_labels(truth, "label", config["labels"])
    for f in images.iterdir():
        if f.is_symlink() or not f.is_file() or f.name not in ids:
            raise RuntimeError("The image folder must contain only indexed images")
        del ids[f.name]
    if ids:
        raise RuntimeError("Missing test images")
    return images, truth


def evaluate(work: Path, count: int, sha: str, stage):
    """Returns (public report, private report). Raises UserError for the submission's faults."""
    stage("Checking archive")
    try:
        packages = prepare(work, count, sha)
    except Exception as exc:
        raise UserError("Check the ZIP, manifest, predictor, weights and requirements using the starter kit. " + str(exc)[:200])
    for part in work.glob("part*"):
        part.unlink()
    (work / "upload.zip").unlink(missing_ok=True)
    images, truth = checked_suite()

    stage("Installing dependencies")
    venv = work / "venv"
    subprocess.run([sys.executable, "-m", "venv", "--system-site-packages", str(venv)], check=True, timeout=300)
    python = venv_python(venv)
    if packages.strip():
        (work / "requirements.txt").write_text(packages)
        run([str(python), "-m", "pip", "install", "--disable-pip-version-check", "--no-input", "--only-binary", ":all:",
             "-r", str(work / "requirements.txt")], 600,
            "Dependency setup failed. Use compatible PyPI wheels and plain package names.", env=plain_env())

    stage("Running on GPU")
    output = work / "output"
    start = time.monotonic()
    run([str(python), "-I", str(HARNESS)], 900, "Evaluation failed. Check Predictor, device support, output labels and runtime.",
        cwd=work, env=plain_env(DEVICE=device(python), CLASSES=json.dumps(config["labels"]), TEST_DATA_DIR=str(images),
                                SUBMISSION_DIR=str(work / "submission"), OUTPUT_DIR=str(output)))
    elapsed = time.monotonic() - start
    predictions = output / "predictions.csv"
    if not predictions.is_file() or not 0 < predictions.stat().st_size <= 16 * 1024**2:
        raise UserError("The predictor wrote no valid predictions.")

    stage("Scoring")
    try:
        return score(truth, predictions, config["labels"], os.environ["SPLIT_SEED"], elapsed)
    except ValueError as exc:
        raise UserError("Predictions could not be scored: " + str(exc))


def cleanup(work: Path):
    shutil.rmtree(work, ignore_errors=True)
