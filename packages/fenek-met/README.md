# fenek-met

**Replay a recorded scientific workflow in Python.** Export the saved Kenya rainfall-onset report, inspect its artifacts, and verify their hashes.

For developers and analysts evaluating FENEK’s public examples. This package replays recorded work; it does not run the private engine or produce a fresh forecast.

[See the example gallery](https://h1nokam1kagura.github.io/fenek-kit/gallery/) · [What FENEK is for](https://h1nokam1kagura.github.io/fenek-kit/)

A small, offline replay of a real FENEK workflow using artifacts already released
in the [public gallery](https://h1nokam1kagura.github.io/fenek-kit/gallery/kenya-short-rains.html).
No account, network, model download or runtime dependency is required.

```sh
pip install fenek-met
fenek-met list
fenek-met verify
fenek-met replay kenya-short-rains --output ./kenya-replay
```

Open `kenya-replay/report.html` in a browser. It includes the saved map, 13 recorded
stages, outcome counts, source attribution and the recorded comparison of onset
definitions. Expand each stage to inspect its recorded detail. The JSON record and
an output hash manifest accompany the report. The output directory must not exist.

This is a **recorded replay, not live model execution**. It does not fetch rainfall,
recalculate onset, simulate new answers or expose the private FENEK engine. No
parameter overrides are offered. The record is curated from author-run outputs,
not a complete raw trace; the advisory reviewer is explicitly marked not run.
Unknown timings stay unknown. Recorded scientific limitations remain visible.

`verify` checks that bundled bytes match the package manifest; it does not independently
authenticate the original run or establish scientific validity. The manifest pins
the public Git commit and SHA-256 of every bundled artifact. Outputs are reproducible
for the same package version (no invented timestamps, model costs or events).

The data are author-derived CHIRPS results, not synthetic rainfall or the underlying
observations. CHIRPS attribution and data terms are retained in `NOTICE`; Apache-2.0
covers code only. This public distribution is a replay utility, not the full private
meteorology domain pack. Python 3.10 or newer is required.

For development: `python tools/sync-met-replay.py`, then build this directory with
`python -m build packages/fenek-met`. Run `python -m unittest discover -s packages/fenek-met/tests`
after installing the wheel. Artifact synchronization is explicit and never runs at
installation or runtime.
