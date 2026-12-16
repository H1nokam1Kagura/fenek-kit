"""Replay the immutable public record without invoking a model or network."""

import argparse
import base64
import hashlib
import html
import json
from importlib.resources import files
from pathlib import Path

from . import __version__

RUN = "kenya-short-rains"
MODE = "Recorded replay; no live execution"


def digest(data):
    return hashlib.sha256(data).hexdigest()


def encode(value):
    return (json.dumps(value, ensure_ascii=False, sort_keys=True, indent=2) + "\n").encode("utf-8")


def verify_assets(manifest, assets):
    """Check the complete bundled asset set against the published manifest."""
    if set(assets) != set(manifest["files"]):
        raise ValueError("Bundled artifact set does not match the manifest")
    for name, expected in manifest["files"].items():
        if digest(assets[name]) != expected:
            raise ValueError(f"Artifact integrity check failed: {name}")
    record = json.loads(assets[RUN + ".json"])
    if record.get("schema") != "fenek-gallery-replay/1":
        raise ValueError("Unsupported recorded replay schema")
    if digest(assets["map.png"]) != record["display_map_sha256"]:
        raise ValueError("Saved map does not match the recorded display hash")
    return record


def load():
    root = files("fenek_met").joinpath("artifacts")
    manifest = json.loads(root.joinpath("manifest.json").read_bytes())
    assets = {p.name: p.read_bytes() for p in root.iterdir() if p.name != "manifest.json"}
    return manifest, assets, verify_assets(manifest, assets)


def report(record, manifest, notice, map_bytes):
    esc = html.escape
    stages = []
    for event in record["events"]:
        elapsed = event.get("elapsed_s")
        timing = "Timing not recorded" if elapsed is None else f"Recorded elapsed: {elapsed} seconds"
        stages.append(
            f'<details><summary>{esc(event["title"])} — {esc(event["outcome"])}</summary>'
            f'<p>{esc(event["detail"])}</p><p>{esc(timing)}</p></details>'
        )
    image_url = "data:image/png;base64," + base64.b64encode(map_bytes).decode("ascii")
    map_html = f'<img alt="Saved Kenya rainfall-onset map" src="{image_url}">'
    # Preserve every non-image field, including comparison limitations and unknowns.
    metadata = record
    return ("<!doctype html><html lang='en'><meta charset='utf-8'>"
            "<meta name='viewport' content='width=device-width,initial-scale=1'>"
            "<title>FENEK recorded run replay</title><style>"
            "body{max-width:1000px;margin:2rem auto;padding:0 1rem;font:17px system-ui;color:#173b35}"
            "img{max-width:100%}details{padding:1rem;border-bottom:1px solid #ccd}"
            "summary{cursor:pointer}pre{white-space:pre-wrap;overflow-wrap:anywhere;font-size:14px}"
            ".mode{background:#e6f0ed;padding:1rem}</style>"
            f'<h1>{esc(record["title"])}</h1><p class="mode"><strong>{MODE}.</strong> '
            'A curated account of a real author-run workflow, not a complete raw trace. '
            'Expanding stages reveals recorded information; it does not execute them.</p>'
            f'<p>Source: {esc(record["source"])}</p>'
            '<h2>Recorded limitations</h2><ul>'
            + "".join(f'<li>{esc(v)}</li>' for v in record["limits"])
            + '</ul><h2>Saved result</h2>' + map_html
            + '<h2>Recorded workflow</h2>' + "".join(stages)
            + '<h2>Complete recorded metadata and comparison</h2><pre>'
            + esc(encode(metadata).decode()) + '</pre><h2>Artifact provenance</h2><pre>'
            + esc(encode(manifest).decode()) + '</pre><h2>Attribution and terms</h2><pre>'
            + esc(notice) + '</pre></html>').encode("utf-8")


def replay(output):
    manifest, assets, record = load()
    rendered = report(record, manifest, assets["NOTICE"].decode("utf-8"), assets["map.png"])
    payloads = {"record.json": assets[RUN + ".json"], "report.html": rendered,
                "NOTICE": assets["NOTICE"], "LICENSE": assets["LICENSE"]}
    output_manifest = {"schema": "fenek-replay-output/1", "package": "fenek-met",
                       "version": __version__, "mode": MODE, "source": manifest,
                       "files": {k: digest(v) for k, v in payloads.items()}}
    output.mkdir(parents=True, exist_ok=False)
    for name, data in payloads.items():
        (output / name).write_bytes(data)
    (output / "manifest.json").write_bytes(encode(output_manifest))
    return record


def main(argv=None):
    parser = argparse.ArgumentParser(description=MODE, allow_abbrev=False)
    parser.add_argument("--version", action="version", version=__version__)
    commands = parser.add_subparsers(dest="command", required=True)
    commands.add_parser("list", help="List bundled recorded runs")
    commands.add_parser("verify", help="Verify bundled artifact hashes (not scientific validation)")
    run = commands.add_parser("replay", help="Export an offline recorded replay", allow_abbrev=False)
    run.add_argument("run", choices=[RUN])
    run.add_argument("--output", required=True, type=Path)
    args = parser.parse_args(argv)
    try:
        if args.command == "replay":
            record = replay(args.output)
            print(f'{MODE}: {record["title"]}\nReport: {args.output / "report.html"}')
        else:
            _, _, record = load()
            print(f'{RUN}: {record["title"]}' if args.command == "list"
                  else "Bundled artifact hashes verified; not scientific validation.")
        return 0
    except (OSError, ValueError, KeyError) as error:
        parser.exit(1, f"fenek-met: {error}\n")
