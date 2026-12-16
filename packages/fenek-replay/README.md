# @fenek/replay

**Replay a recorded scientific workflow in Node.** Export the saved Kenya rainfall-onset report, inspect its artifacts, and verify their hashes.

For developers and analysts evaluating FENEK’s public examples. This package replays recorded work; it does not run the private engine or produce a fresh forecast.

[See the example gallery](https://h1nokam1kagura.github.io/fenek-kit/gallery/) · [What FENEK is for](https://h1nokam1kagura.github.io/fenek-kit/)

An offline replay of the real Kenya short-rains workflow already in the
[public FENEK gallery](https://h1nokam1kagura.github.io/fenek-kit/gallery/kenya-short-rains.html).

```sh
npm install --global @fenek/replay
fenek-replay list
fenek-replay replay kenya-short-rains --output ./kenya-replay
fenek-replay verify ./kenya-replay
```

Open `kenya-replay/report.html` to inspect the saved map, 13 recorded stages,
onset-definition comparison, provenance and limitations. Expanding a stage reveals
recorded information, not new execution. No runtime dependencies, credentials or
network are required. Installation downloads the package.

This is a replay of a real run, not a live model or a new prediction. The curated
record is not a complete raw transcript. Unknown timings and the advisory review
marked not run remain visible. Hashes check artifact consistency, not independent
scientific validity. No private engine or source observations are included.

`fenek-replay verify` checks bundled artifacts. With a directory argument it checks
all expected exported files; extra files are not checked. Replay refuses existing
output directories. The parent directory must exist; a failed write can leave a
partial export. The public artifact bundle is identical to the Python and Rust
replay bundle. Apache-2.0 covers code; attribution and data terms remain in NOTICE.

The library exports `verifyBundle()`, `verifyExport(directory)` and `replay(directory)`.
The bundle is generated explicitly by `python tools/sync-node-replay.py`; there are
no install/postinstall scripts or model downloads. Node.js 18 or newer is required.
