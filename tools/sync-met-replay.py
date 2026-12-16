"""Copy only existing public assets, with a pinned source revision, into the wheel."""
import hashlib
import base64
import json
import re
from pathlib import Path
import subprocess

ROOT = Path(__file__).resolve().parents[1]
PACKAGE = ROOT / "packages" / "fenek-met"
DEST = PACKAGE / "src" / "fenek_met" / "artifacts"
SOURCES = {"kenya-short-rains.json": "gallery/kenya-short-rains.json",
           "NOTICE": "NOTICE", "LICENSE": "LICENSE"}

def main():
    revision = subprocess.check_output(["git", "rev-parse", "HEAD"], cwd=ROOT, text=True).strip()
    DEST.mkdir(parents=True, exist_ok=True)
    hashes = {}
    for name, source in SOURCES.items():
        # Pull committed bytes, not an unreviewed or newline-transformed worktree copy.
        data = subprocess.check_output(["git", "show", f"{revision}:{source}"], cwd=ROOT)
        (DEST / name).write_bytes(data)
        hashes[name] = hashlib.sha256(data).hexdigest()
    page_path = "gallery/kenya-short-rains.html"
    page = subprocess.check_output(["git", "show", f"{revision}:{page_path}"], cwd=ROOT)
    record = json.loads((DEST / "kenya-short-rains.json").read_bytes())
    images = [base64.b64decode(value, validate=True) for value in
              re.findall(rb"data:image/png;base64,([A-Za-z0-9+/=]+)", page)]
    matches = [data for data in images if hashlib.sha256(data).hexdigest() == record["display_map_sha256"]]
    if not matches:
        raise ValueError("Saved HTML contains no map matching the record's display_map_sha256")
    (DEST / "map.png").write_bytes(matches[0])
    hashes["map.png"] = record["display_map_sha256"]
    (PACKAGE / "LICENSE").write_bytes((DEST / "LICENSE").read_bytes())
    manifest = {"schema": "fenek-public-artifacts/1", "repository":
                "https://github.com/H1nokam1Kagura/fenek-kit", "commit": revision,
                "source_paths": SOURCES, "files": hashes,
                "map_extraction": {"source_path": page_path,
                    "source_sha256": hashlib.sha256(page).hexdigest(),
                    "method": "Decode embedded PNG whose SHA-256 matches record display_map_sha256"}}
    (DEST / "manifest.json").write_text(json.dumps(manifest, sort_keys=True, indent=2) + "\n", encoding="utf-8")

if __name__ == "__main__":
    main()
