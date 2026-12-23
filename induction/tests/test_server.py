"""End to end on the starter kit sample, with an in-memory stand-in for Supabase.
Run from induction/: python -m unittest discover -s tests -t ."""
import copy
import csv
import hashlib
import io
import os
import time
import unittest
import zipfile
from pathlib import Path
from unittest.mock import patch

from fastapi.testclient import TestClient

os.environ.setdefault("SPLIT_SEED", "test-seed")
os.environ.setdefault("SUPABASE_SECRET_KEY", "unused")
os.environ.setdefault("ADMIN_KEY", "admin-pass")
os.environ.setdefault("OWNER_KEY", "owner-pass")
from server import app as server  # noqa: E402
from server.config import config  # noqa: E402

KIT = Path(__file__).resolve().parent.parent / "starter_kit"


class FakeStorage:
    def __init__(self):
        self.users, self.ctl = {}, dict(paused=False, frozen=False, revealed=False, board=[])

    def user(self, email, columns=None):
        u = self.users.get(email)
        return copy.deepcopy(dict(u, revision=0)) if u else None

    def create_user(self, email, username):
        if any(u["username"].lower() == username.lower() for u in self.users.values()):
            raise server.UsernameTaken
        self.users.setdefault(email, {"username": username, "state": {"results": []}})

    def update_user(self, email, change):
        state = copy.deepcopy(self.users[email]["state"])
        result = change(state)
        if result is not None:
            self.users[email]["state"] = state
        return result

    def controls(self):
        return dict(self.ctl)

    def update_controls(self, values):
        self.ctl.update(values)

    def leaderboard(self, private):
        return []

    def counts(self):
        return {"users": len(self.users)}


def sample_zip():
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w") as z:
        for f in (KIT / "submission").rglob("*"):
            if f.is_file() and "__pycache__" not in f.parts:
                z.write(f, "submission/" + f.relative_to(KIT / "submission").as_posix())
    return buf.getvalue()


class ServerTest(unittest.TestCase):
    def setUp(self):
        self.db = FakeStorage()
        labels = sorted({row["label"] for row in csv.DictReader(open(KIT / "sample_data" / "labels.csv"))})
        truth = Path(self.tmp()) / "truth.csv"
        rows = list(csv.DictReader(open(KIT / "sample_data" / "labels.csv")))
        key = "image_id" if "image_id" in rows[0] else next(iter(rows[0]))
        truth.write_text("image_id,label\n" + "".join(f"{r[key]},{r['label']}\n" for r in rows))
        images = Path(self.tmp()) / "images"
        images.mkdir()
        for r in rows:
            (images / r[key]).write_bytes((KIT / "sample_data" / r[key]).read_bytes())
        self.patches = [patch.object(server, "storage", lambda: self.db),
                        patch.dict(config, images=str(images), truth=str(truth), labels=labels, device="cpu",
                                   registration_open=True, start=0, end=time.time() + 999)]
        for p in self.patches:
            p.start()
        self.client = TestClient(server.api)

    def tmp(self):
        import tempfile
        d = tempfile.mkdtemp()
        self.addCleanup(__import__("shutil").rmtree, d, True)
        return d

    def tearDown(self):
        for p in self.patches:
            p.stop()

    def test_submission_scores_and_keeps_only_metrics(self):
        data = sample_zip()
        sha = hashlib.sha256(data).hexdigest()
        r = self.client.post("/api/v1/uploads", json=dict(email="Student@iiti.ac.in", username="tester_1", sha=sha, size=len(data)))
        self.assertEqual(r.status_code, 200, r.text)
        job = r.json()
        for n, start in enumerate(range(0, len(data), job["chunk"])):
            self.assertEqual(self.client.post(f"/api/v1/uploads/{job['id']}/{n}", content=data[start:start + job["chunk"]]).status_code, 200)
        self.client.post(f"/api/v1/uploads/{job['id']}/complete")
        for _ in range(600):
            poll = self.client.get(f"/api/v1/jobs/{job['id']}").json()
            if poll["done"]:
                break
            time.sleep(0.5)
        self.assertIsNone(poll["error"], poll["error"])
        self.assertIn("confusion", poll["report"])
        [row] = self.db.users["student@iiti.ac.in"]["state"]["results"]
        self.assertEqual(set(row), {"id", "sha", "time", "public", "private"})
        status = self.client.post("/api/v1/status", json={"email": "student@iiti.ac.in"}).json()
        self.assertEqual(status["remaining"], 2)
        again = self.client.post("/api/v1/uploads", json=dict(email="student@iiti.ac.in", username="tester_1", sha=sha, size=len(data)))
        self.assertEqual(again.status_code, 409)

    def test_username_must_match_email(self):
        self.db.create_user("a@iiti.ac.in", "alpha")
        r = self.client.post("/api/v1/uploads", json=dict(email="a@iiti.ac.in", username="beta", sha="0" * 64, size=10))
        self.assertEqual(r.status_code, 409)
        r = self.client.post("/api/v1/uploads", json=dict(email="b@iiti.ac.in", username="ALPHA", sha="0" * 64, size=10))
        self.assertEqual(r.status_code, 409)

    def test_admin_needs_key_and_owner_reveals(self):
        admin = config["admin_emails"][0]
        self.assertEqual(self.client.post("/api/v1/admin", json=dict(email=admin, key="wrong", action="status")).status_code, 404)
        self.assertEqual(self.client.post("/api/v1/admin", json=dict(email="x@iiti.ac.in", key="admin-pass", action="status")).status_code, 404)
        self.assertTrue(self.client.post("/api/v1/admin", json=dict(email=admin, key="admin-pass", action="pause")).json()["paused"])
        self.assertEqual(self.client.post("/api/v1/admin", json=dict(email=admin, key="admin-pass", action="reveal")).status_code, 403)
        with patch.dict(config, end=0):
            r = self.client.post("/api/v1/admin", json=dict(email=config["owner_email"], key="owner-pass", action="reveal"))
        self.assertTrue(r.json()["revealed"])


if __name__ == "__main__":
    unittest.main()
