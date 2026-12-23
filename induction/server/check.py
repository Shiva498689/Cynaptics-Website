"""Reassemble an upload, verify its SHA-256 and validate the archive. Runs before any test data is touched."""
import hashlib
import json
import re
import sys
import zipfile
from pathlib import Path
from packaging.requirements import Requirement
from shared.validation import extract

def prepare(root, count, expected):
    sha = hashlib.sha256()
    archive = root / "upload.zip"
    with archive.open("wb") as fp:
        for i in range(count):
            block = (root / f"part{i}").read_bytes()
            fp.write(block)
            sha.update(block)
    if sha.hexdigest() != expected:
        raise ValueError("Upload checksum mismatch.")
    files = root / "submission"
    extract(archive, files)
    requirements = (files / "requirements.txt").read_text("utf-8-sig")
    if len(requirements) > 16384:
        raise ValueError("Requirements file too large.")
    packages = []
    for line in requirements.splitlines():
        line = line.partition("#")[0].strip()
        if not line:
            continue
        spec = Requirement(line)
        if spec.url or spec.extras or spec.marker or not re.fullmatch(r"[a-zA-Z0-9_.!,<>=~*+ -]+", line):
            raise ValueError("Use plain package names with optional versions.")
        packages.append(str(spec))
    if len(packages)>64:
        raise ValueError("Too many dependencies.")
    with zipfile.ZipFile(root/"validated.zip","w",zipfile.ZIP_DEFLATED) as z:
        for f in files.rglob("*"):
            if f.is_file():
                z.write(f,f.relative_to(files))
    return "\n".join(packages)
