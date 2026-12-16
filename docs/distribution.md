# Public identity and distribution

The canonical public source is [FENEK Kit on GitHub](https://github.com/H1nokam1Kagura/fenek-kit).
The [published site](https://h1nokam1kagura.github.io/fenek-kit/) illustrates FENEK's approach;
the [release archive](https://github.com/H1nokam1Kagura/fenek-kit/releases) supplies versioned snapshots.
The public kit and the private implementation have separate versions and access requirements.
See [MIRROR.md](../MIRROR.md) for implementation access.

## Domain family

These names identify parts of the FENEK family, not a claim that every domain has
a public executable package. This page is the public naming reference.

| Name | Intended domain | Public distribution status as checked 16 December 2026 |
|---|---|---|
| FENEK | Shared evidence-traced workflow machinery | `fenek` on PyPI is a 0.0.0 placeholder, not the engine. |
| FENEK.met | Meteorological workflows | No public `fenek-met` PyPI project found; kit examples do not install the pack. |
| FENEK.geo | Geospatial workflows | `fenek-geo` on PyPI is a 0.0.0 placeholder. |
| FENEK.ag | Agricultural workflows | `fenek-ag` on PyPI is a 0.0.0 placeholder. |
| FENEK.fin | Financial workflows | `fenek-fin` on PyPI is a 0.0.0 placeholder. |
| FENEK.impact | Impact modeling and portfolio scenarios | Proposed extension; no public `fenek-impact` PyPI project found. |
| FENEK Kit | This public explainer and recorded examples | GitHub source, Pages and versioned public-kit releases. No public `fenek-kit` PyPI project found. |

PyPI normalizes dots, underscores and hyphens, so `fenek.met` and `fenek-met`
refer to the same distribution name. Python import paths are a separate concern.
A missing registry entry is not a guarantee that registration will be accepted.
The existing placeholders are not functional releases or durable reservations:
[PyPI's name-retention policy](https://docs.pypi.org/project-management/name-retention/)
treats empty name-squatting projects as invalid. Real public releases should contain
useful approved functionality and link back to their public source.

## Run the public kit

Download a release or clone this repository, then open `index.html` in a browser.
Recorded examples work without credentials. Optional live mode has separate
access and data-sharing requirements described in the main README.

For serving the site locally, a container is built from the same public source by
the release workflow and published under the repository owner's GitHub namespace:

```sh
docker run --rm -p 127.0.0.1:8080:8080 ghcr.io/h1nokam1kagura/fenek-kit:0.1.1
```

Open `http://localhost:8080`. The image serves static public files only; it does not
run the private engine or fetch new scientific results. Use the release's immutable
image digest when reproducibility matters. Availability is established by a successful
release workflow and an anonymous pull check; the README is not proof that an image
was published or is publicly accessible. Images currently target Linux amd64.

New GHCR packages initially have private visibility. Until the package owner enables
public access in GitHub's package settings, download `fenek-kit-linux-amd64.tar.gz`
and `SHA256SUMS` from the public release. Verify the archive checksum, then run:

```sh
docker load -i fenek-kit-linux-amd64.tar.gz
docker run --rm -p 127.0.0.1:8080:8080 fenek-kit:0.1.1
```

This release-asset route does not require a GHCR login. The static source archive
remains an alternative for users who do not use Docker.

## Registry ownership and future packages

GitHub repositories, GHCR images, npm scopes, Hugging Face organizations and PyPI
projects have distinct ownership systems. Owning one does not reserve the others.
For this kit, use `H1nokam1Kagura/fenek-kit` and
`ghcr.io/h1nokam1kagura/fenek-kit`; future domain artifacts can use the same controlled
GitHub owner namespace without creating empty repositories for every name.

Additional npm/Hugging Face accounts or an official MCP Registry entry should serve
an actual maintained package, model, dataset, Space or MCP server. This static kit
is not an MCP server. No such registrations are implied by this page.

## Citation and support

Use [CITATION.cff](../CITATION.cff) and include the release version or commit.
Preserve [LICENSE](../LICENSE) and [NOTICE](../NOTICE), including separate data terms.
Report public-kit problems through [GitHub issues](https://github.com/H1nokam1Kagura/fenek-kit/issues).
Do not attach credentials, personal data or private implementation material.
