# FENEK public recorded-run replay

**Replay a recorded scientific workflow in Rust.** Export the saved Kenya rainfall-onset report, inspect its artifacts, and verify their hashes.

For developers and analysts evaluating FENEK’s public examples. This package replays recorded work; it does not run the private engine or produce a fresh forecast.

[See the example gallery](https://h1nokam1kagura.github.io/fenek-kit/gallery/) · [What FENEK is for](https://h1nokam1kagura.github.io/fenek-kit/)

A small Rust CLI and library for inspecting the real Kenya short-rains workflow
already released in the [public FENEK gallery](https://h1nokam1kagura.github.io/fenek-kit/gallery/kenya-short-rains.html).

```sh
cargo install fenek --locked
fenek list
fenek verify
fenek replay kenya-short-rains --output ./kenya-replay
fenek verify ./kenya-replay
```

Open `kenya-replay/report.html`. It includes the saved map, 13 recorded stages,
onset-definition comparison, attribution, limitations and hash manifests. Expanding
a stage reveals saved information; it does not execute it. No credentials, network
or private engine are used at runtime. Installation downloads the crate and its
dependencies. The output directory must not exist; its parent must exist.

This is **a replay of a real run, not a live run of a mock model**. No parameter
overrides or invented predictions are offered. The record is curated, not a complete
raw trace. Unknown timings and the advisory review marked not run remain visible.
Hash verification establishes consistency, not independent scientific validation.
The source observations are not bundled. Extra files in an export are not verified.

The Rust package exports the same report and records as the public Python `fenek-met`
package. Assets are generated explicitly with `python tools/sync-rust-replay.py`
from the public Python replay code and public artifacts; generation never runs at
install time. Apache-2.0 covers code; data terms and attribution remain in NOTICE.
The private FENEK implementation is not included.

```rust,no_run
fenek::verify_bundle()?;
fenek::replay(std::path::Path::new("kenya-replay"))?;
fenek::verify_export(std::path::Path::new("kenya-replay"))?;
# Ok::<(), Box<dyn std::error::Error>>(())
```
