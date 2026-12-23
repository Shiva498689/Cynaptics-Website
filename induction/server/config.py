"""Settings for the evaluation server. Values come from settings.json and the environment."""
import json
import os
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def _load_env():
    env = ROOT / ".env"
    if env.exists():
        for line in env.read_text(encoding="utf8").splitlines():
            key, sep, value = line.partition("=")
            if sep and not line.lstrip().startswith("#"):
                os.environ.setdefault(key.strip(), value.strip())


_load_env()
config = json.loads((ROOT / "settings.json").read_text(encoding="utf8"))
DAY = 86400
CHUNK = 4 * 1024**2
LIMIT = 3


def owner():
    return config["owner_email"].strip().lower()


def role(email):
    if email == owner():
        return "super_admin"
    if email in {x.strip().lower() for x in config["admin_emails"]}:
        return "admin"
    return "student"


def open_now(controls):
    if controls.get("paused"):
        return False
    # Rehearsals only: CYNAPTICS_TEST_OPEN=1 opens submissions outside the dates. Never set it in production.
    if os.getenv("CYNAPTICS_TEST_OPEN") == "1":
        return True
    in_window = config["start"] <= time.time() < config["end"]
    return config.get("registration_open", False) and in_window


def data_path(value):
    path = Path(value)
    return path if path.is_absolute() else ROOT / path


def dataset_ready():
    return bool(config["images"] and config["truth"] and len(config["labels"]) >= 2)


def use_dataset_folder(folder):
    """Reads <folder>/dataset.json ({"images": "images", "truth": "truth.csv", "labels": [...]}) if
    present, with paths relative to the folder. Used for the Modal dataset volume."""
    spec = Path(folder) / "dataset.json"
    if spec.is_file():
        data = json.loads(spec.read_text(encoding="utf8"))
        config.update(images=str(Path(folder) / data["images"]), truth=str(Path(folder) / data["truth"]), labels=data["labels"])
