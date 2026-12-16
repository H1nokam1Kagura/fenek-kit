import hashlib
import base64
import json
import re
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

from fenek_met.cli import load, verify_assets


class ReplayTests(unittest.TestCase):
    def invoke(self, *args):
        return subprocess.run([sys.executable, "-m", "fenek_met", *args], capture_output=True, text=True)

    def test_installed_replay_and_repeatability(self):
        with tempfile.TemporaryDirectory() as temp:
            first, second = Path(temp) / "first", Path(temp) / "second"
            for output in (first, second):
                result = self.invoke("replay", "kenya-short-rains", "--output", str(output))
                self.assertEqual(result.returncode, 0, result.stderr)
            self.assertEqual({p.name: p.read_bytes() for p in first.iterdir()},
                             {p.name: p.read_bytes() for p in second.iterdir()})
            record = json.loads((first / "record.json").read_bytes())
            self.assertEqual(record["counts"]["onset"], 20671)
            self.assertEqual(len(record["events"]), 13)
            review = next(e for e in record["events"] if e["title"] == "Advisory review")
            self.assertEqual(review["outcome"], "Not run")
            report = (first / "report.html").read_text(encoding="utf-8")
            embedded = re.search(r'data:image/png;base64,([A-Za-z0-9+/=]+)', report)
            self.assertIsNotNone(embedded, "Report must include the saved map")
            self.assertEqual(hashlib.sha256(base64.b64decode(embedded[1])).hexdigest(),
                             record["display_map_sha256"])
            for expected in ("data:image/png;base64,", "Timing not recorded", "no live execution",
                             "not independent scientific validation", "censored", "Not run"):
                self.assertIn(expected, report)
            manifest = json.loads((first / "manifest.json").read_bytes())
            for name, sha in manifest["files"].items():
                self.assertEqual(hashlib.sha256((first / name).read_bytes()).hexdigest(), sha)
            before = (first / "report.html").read_bytes()
            self.assertNotEqual(self.invoke("replay", "kenya-short-rains", "--output", str(first)).returncode, 0)
            self.assertEqual(before, (first / "report.html").read_bytes())

    def test_tampering_and_missing_assets_fail(self):
        manifest, assets, _ = load()
        assets["kenya-short-rains.json"] += b" "
        with self.assertRaisesRegex(ValueError, "integrity"):
            verify_assets(manifest, assets)
        del assets["NOTICE"]
        with self.assertRaisesRegex(ValueError, "artifact set"):
            verify_assets(manifest, assets)

    def test_cli_boundaries(self):
        self.assertEqual(self.invoke("verify").returncode, 0)
        self.assertIn("kenya-short-rains", self.invoke("list").stdout)
        self.assertNotEqual(self.invoke("replay", "invented", "--output", "unused").returncode, 0)
        self.assertNotEqual(self.invoke("replay", "kenya-short-rains", "--seed", "42").returncode, 0)


if __name__ == "__main__":
    unittest.main()
