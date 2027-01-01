"""Verify a clean, local-only Git checkout without changing the user's index."""
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile


def git(directory, *args):
    subprocess.run(["git", "-C", directory, *args], check=True)


with tempfile.TemporaryDirectory() as work:
    root = Path(work)
    source = root / "source"
    source.mkdir()
    paths = [Path(name) for name in ("main.py", "runtime.py", "images.txt", "images.lock", "requirements.txt", "lab")]
    for folder in ("automation", "devsecops", "gitops", "observability", "developer-platform", "scripts"):
        for path in Path(folder).rglob("*"):
            if (path.is_file() and not path.is_symlink() and
                (path.suffix in {".yaml", ".yml", ".py", ".sh", ".json"} or
                 path.name in {"Dockerfile", ".dockerignore"})):
                paths.append(path)
    for path in paths:
        dest = source / path
        dest.parent.mkdir(exist_ok=True, parents=True)
        shutil.copy2(path, dest)
    git(source, "init", "-q", "-b", "main")
    git(source, "add", ".")
    git(source, "-c", "user.name=Local", "-c", "user.email=test@example.invalid",
        "commit", "-qm", "Synthetic lab rehearsal")
    git(root, "clone", "-q", "--no-local", str(source), "checkout")
    clone = root / "checkout"
    assert not subprocess.check_output(["git", "status", "--porcelain"], cwd=clone)
    print("Verifying fresh checkout with isolated tool cache")
    subprocess.run(["bash", "scripts/run.sh", "verify", "--record"], cwd=clone, check=True)
    result = Path("evidence/verified.json")
    if sys.argv[1:] == ["--record"]:
        result.parent.mkdir(exist_ok=True)
        tmp = result.with_suffix(".tmp")
        shutil.copyfile(clone / result, tmp)
        os.replace(tmp, result)
    elif result.read_bytes() != (clone / result).read_bytes():
        sys.exit("Recorded evidence differs from fresh results")
    print("Clean checkout passed")
