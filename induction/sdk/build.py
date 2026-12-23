"""Stage the common validator from the server source in a clean wheel build."""

import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

import argparse
from urllib.parse import urlsplit

root = Path(__file__).resolve().parent
options = argparse.ArgumentParser(description=__doc__)
options.add_argument("--url", default="", help="API origin to build in, e.g. https://api.example.org (no /api/v1)")
options.add_argument("--out", type=Path, default=root.parent.parent / "public" / "induction", help="wheel destination (served by the website)")
args = options.parse_args()
args.out = args.out.resolve()
url = args.url.strip().rstrip("/").removesuffix("/api/v1")
if url:
    u = urlsplit(url)
    if not (u.scheme == "https" or u.hostname in ("localhost", "127.0.0.1")) or u.path or u.query:
        sys.exit("Use an HTTPS origin such as https://api.example.org")
with tempfile.TemporaryDirectory(dir=root) as temp:
    stage = Path(temp)
    shutil.copy(root / "pyproject.toml", stage)
    shutil.copy(root / "README.md", stage)
    dest = stage / "cynaptics"
    dest.mkdir()
    for path in (root / "cynaptics").glob("*.py"):
        shutil.copy(path, dest)
    if url:
        text = (root / "cynaptics" / "_defaults.py").read_text()
        (dest / "_defaults.py").write_text(text.replace('URL = ""', f"URL = {url!r}", 1))
    for name in ("manifest.schema.json", "validation.py"):
        shutil.copy(root.parent / "shared" / name, dest)
    subprocess.run(
        [
            sys.executable,
            "-m",
            "pip",
            "wheel",
            "--no-build-isolation",
            "--no-deps",
            "--no-index",
            "-w",
            str(args.out),
            ".",
        ],
        cwd=stage,
        check=True,
    )
