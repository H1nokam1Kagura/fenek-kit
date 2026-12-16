# Public identity and distribution

The canonical public source is [FENEK Kit on GitHub](https://github.com/H1nokam1Kagura/fenek-kit).
The [published site](https://h1nokam1kagura.github.io/fenek-kit/) illustrates FENEK's approach;
the [release page](https://github.com/H1nokam1Kagura/fenek-kit/releases) is the place to check for tagged snapshots.
The public kit and the private implementation have separate versions and access requirements.
See [MIRROR.md](../MIRROR.md) for implementation access.

See the [public footprint directory](public-footprint.md) for all live accounts, packages and galleries.

## Domain family

These names identify parts of the FENEK family, not a claim that every domain has
a public executable package. This page is the public naming reference.

| Name | Intended domain | Public distribution status as checked 16 December 2026 |
|---|---|---|
| FENEK | Shared evidence-traced workflow machinery | `fenek` on PyPI is a 0.0.0 placeholder, not the engine. |
| FENEK.met | Meteorological workflows | [`fenek-met` 0.1.0 on PyPI](https://pypi.org/project/fenek-met/0.1.0/) replays a public recorded run; it is not the private meteorology pack. |
| FENEK.geo | Geospatial workflows | `fenek-geo` on PyPI is a 0.0.0 placeholder. |
| FENEK.ag | Agricultural workflows | `fenek-ag` on PyPI is a 0.0.0 placeholder. |
| FENEK.fin | Financial workflows | `fenek-fin` on PyPI is a 0.0.0 placeholder. |
| FENEK.impact | Impact modeling and portfolio scenarios | Proposed extension; no public `fenek-impact` PyPI project found. |
| FENEK Kit | This public explainer and recorded examples | GitHub source and Pages; check the release page for tagged snapshots. No public `fenek-kit` PyPI project found. |

PyPI normalizes dots, underscores and hyphens, so `fenek.met` and `fenek-met`
refer to the same distribution name. Python import paths are a separate concern.
A missing registry entry is not a guarantee that registration will be accepted.
The existing placeholders are not functional releases or durable reservations:
[PyPI's name-retention policy](https://docs.pypi.org/project-management/name-retention/)
treats empty name-squatting projects as invalid. Real public releases should contain
useful approved functionality and link back to their public source.

## Run the public kit

Clone this repository, or download a tagged snapshot when available, then open `index.html` in a browser.
Recorded examples work without credentials. Optional live mode has separate
access and data-sharing requirements described in the main README.

## Installable recorded replay

The public replay packages preserve a real saved map, recorded workflow stages,
source attribution and limitations. They do not execute the private engine or
invent predictions for new parameters.

- **Python:** [fenek-met 0.1.0](https://pypi.org/project/fenek-met/0.1.0/),
  [source and usage](../packages/fenek-met/README.md).
- **Rust:** [fenek 0.1.0 on crates.io](https://crates.io/crates/fenek/0.1.0),
  [source and usage](../crates/fenek/README.md). A fresh registry installation, replay
  and exact report/record hashes were verified on Linux; Windows build-helper execution
  was denied on the release host and is not claimed verified.
- **Node:** [@fenek/replay 0.1.0 on npm](https://www.npmjs.com/package/@fenek/replay),
  [source and usage](../packages/fenek-replay/README.md). Fresh registry installation,
  Windows CLI replay and artifact verification passed.
- **Hugging Face:** [FENEK Run Gallery](https://huggingface.co/spaces/fenek-kit/gallery),
  a public Static Space serving the reviewed recorded replay.

For the published Python package:

```sh
python -m pip install fenek-met==0.1.0
python -m fenek_met replay kenya-short-rains --output ./kenya-replay
```

Open `kenya-replay/report.html`. The module invocation also works on Windows hosts
that restrict newly generated console launchers. The same public artifact bundle
underlies the Rust and Node sources; each ecosystem has its own package version.

## Registry ownership and future packages

GitHub repositories, GHCR images, npm scopes, Rust crates, Hugging Face organizations and PyPI
projects have distinct ownership systems. Owning one does not reserve the others.
For this kit, use `H1nokam1Kagura/fenek-kit`; future domain artifacts can use the same controlled
GitHub owner namespace without creating empty repositories for every name.

Additional npm/Hugging Face accounts or an official MCP Registry entry should serve
an actual maintained package, model, dataset, Space or MCP server. This static kit
is not an MCP server. No such registrations are implied by this page.

Rust's crates.io uses a global crate-name registry. Its current policy permits
limited reservations for a genuine project, but not prolonged name squatting
without functionality, purpose or significant development. Check the
[current crates.io policy](https://crates.io/policies) before publishing a crate.
An available-looking name is not a claimed name. Repository links and citation
metadata establish this project's public identity, not exclusive ownership of
the word FENEK across unrelated services.

## Citation and support

Use [CITATION.cff](../CITATION.cff) and include the release version or commit.
Preserve [LICENSE](../LICENSE) and [NOTICE](../NOTICE), including separate data terms.
Report public-kit problems through [GitHub issues](https://github.com/H1nokam1Kagura/fenek-kit/issues).
Do not attach credentials, personal data or private implementation material.
