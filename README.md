<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="web/public/assets/kstore-wordmark-dark.svg">
    <img src="web/public/assets/kstore-wordmark.svg" alt="KStore" width="320">
  </picture>
</p>

<p align="center">
  <b>The AI-Native application monorepo and KStack-styled catalog for the Kense OS Subsystem (KRun + KNix + KAP v1).</b>
</p>

<p align="center">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-Apache--2.0-blue.svg" alt="License: Apache-2.0"></a>
  <a href="https://github.com/kense-labs/kstore/actions/workflows/ci.yml"><img src="https://github.com/kense-labs/kstore/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <img src="https://img.shields.io/badge/language-Pure--K%200.9.3-1a1a1a.svg" alt="Pure-K 0.9.3">
  <img src="https://img.shields.io/badge/protocol-KAP%20v1-15803d.svg" alt="KAP v1">
</p>

<p align="center">
  English | <a href="README.zh-CN.md">简体中文</a>
</p>

---

## What KStore Is

KStore is the single monorepo that stores, verifies, and publishes **AI-Native Pure-K applications** built for the **Kense OS Subsystem** (`KRun + KNix + KAP v1`).

Every application in this repository is meant to be usable by both humans and coding/autonomous agents through explicit, schema-checked **Kense Application Protocol v1 (`kense-os.kap.v1`)** actions rather than screen scraping or ad-hoc shell scripts. The monorepo pairs application sources (`apps/`) with automated admission scripts (`scripts/`), a KStack-styled web storefront (`web/`), and a Pure-K static HTTP server (`server/`).

> **Current status:** `apps/` holds the 10 standard category directories with **zero placeholder or toy apps**. Every catalog build, formal verification gate, conformance runner, and web view is active and ready to ingest real KAP v1 applications.

## Architecture

```mermaid
flowchart LR
  apps["apps/&lt;category&gt;/&lt;app-id&gt;/<br/>Pure-K src + KAP v1 package"] --> build["scripts/build-catalog.mjs<br/>Schema &amp; publisher validation"]
  apps --> verify["scripts/verify-apps.mjs<br/>k verify + k build + 8-frame KAP test"]
  build --> cat["web/src/generated/catalog.json<br/>web/public/catalog.json"]
  cat --> web["web/ (React 19 + Zeron UI)<br/>KStack 48px ActivityBar shell"]
  web --> dist["web/dist/"]
  dist --> srv["server/main.k (Pure-K)<br/>http://127.0.0.1:4180"]
  dist --> pages["GitHub Pages<br/>kense-labs.github.io/kstore/"]
  apps -. "kense package build / approval / install" .-> os["Kense OS Subsystem<br/>KRun + KNix + Desktop Approval"]
```

- **Single source of truth**: `web/` never hardcodes app listings. `scripts/build-catalog.mjs` scans `categories.json` and `apps/*/*/` to produce both the bundled catalog and the machine-readable `/catalog.json` index.
- **Fail-closed admission**: placeholder all-zero publisher keys, missing schemas, orphan actions, and untested features fail `build-catalog.mjs`; counterexamples, unknown solver states, or vacuous proofs fail `verify-apps.mjs`.
- **KStack UI parity**: the storefront shares KStack's Zeron light/dark semantic tokens, 48 px left `ActivityBar`, 44 px header, collapsible category sidebar, 12 px rounded content panel, `⌘K` QuickJump palette, bilingual `zh`/`en` UI, and `QuickStartEmpty` onboarding states.

## Quick Start

### Prerequisites

- **K compiler** `0.9.3+` (`k --version`) — required for `server/main.k` and Pure-K apps under `apps/`
- **Node.js** `22+` and **npm** — required for catalog validation and building `web/`
- **Make** — optional convenience wrapper for all workflows

### Run Locally

```sh
git clone git@github.com:kense-labs/kstore.git
cd kstore

# Install frontend dependencies
make web-install

# Run the full verification gate (catalog, apps, server k verify, web tests & build)
make check

# Build and serve the production site via the Pure-K static HTTP server
make serve
```

Expected output from `make serve`:

```text
KStore serving http://127.0.0.1:4180/ (root: .../kstore/web/dist)
```

Open `http://127.0.0.1:4180/` in a browser, or inspect the generated machine-readable index at `http://127.0.0.1:4180/catalog.json`. For hot-reloading UI development, run `make web-dev`.

## Repository Structure

```text
kstore/
├── categories.json             # Canonical 10-category taxonomy (zh/en metadata & icons)
├── apps/<category>/<app-id>/   # Real Pure-K KAP v1 applications grouped by category
├── scripts/
│   ├── build-catalog.mjs       # Validates KAP metadata & generates catalog.json
│   └── verify-apps.mjs         # Runs k verify, k build & 8-frame KAP v1 conformance tests
├── server/
│   ├── k.kcl                   # Pure-K server package manifest (zero external deps)
│   └── main.k                  # Pure-K static HTTP server (SPA fallback + realpath jail)
├── web/                        # KStack-styled React 19 + TypeScript + Tailwind 4 storefront
│   ├── src/                    # Zeron tokens, ActivityBar, Sidebar, QuickJump, pages
│   ├── public/assets/          # KStore light/dark wordmarks & favicon
│   └── tests/                  # Catalog & filter unit tests
├── .github/workflows/
│   ├── ci.yml                  # Catalog validation, unit tests & production build on PRs
│   └── pages.yml               # GitHub Pages build & deploy (KSTORE_BASE_PATH=/kstore/)
├── Makefile                    # Unified verification, build & local serve targets
├── AGENTS.md                   # Conventions & verification contract for coding agents
└── CONTRIBUTING.md             # Contributor guide for adding new applications
```

## Categories

All applications are organized under the 10 canonical categories defined in [categories.json](categories.json):

| Category | Directory | Scope |
| :--- | :--- | :--- |
| **Office** (`办公`) | `apps/office/` | Document authoring, spreadsheets, slides & collaborative workflows |
| **Games** (`游戏`) | `apps/games/` | Interactive games, strategy engines, tabletop rules & simulations |
| **Tools** (`工具`) | `apps/tools/` | File conversion, encoding, scheduling & local workspace utilities |
| **Finance** (`金融`) | `apps/finance/` | Accounting, market research, quantitative analysis & risk management |
| **Developer** (`研发`) | `apps/dev/` | Code analysis, protocol debugging, dependencies & release tooling |
| **AI & Agents** (`智能体`) | `apps/ai/` | Multi-agent orchestration, prompt tooling, retrieval & evaluations |
| **Data** (`数据`) | `apps/data/` | Offline data profiling, ETL pipelines, statistical modeling & analytics |
| **Security** (`安全`) | `apps/security/` | Cryptographic checks, policy auditing, secret scanning & compliance |
| **Media** (`媒体`) | `apps/media/` | Image, audio, video, vector illustration & multimodal creation |
| **Education** (`教育`) | `apps/education/` | Scientific computing, literature research & interactive learning |

## Adding an AI-Native Application

Both human contributors and coding agents follow the exact same package contract:

1. **Choose a category** from `categories.json` and an app ID matching `^[a-z0-9][a-z0-9-]{0,23}$`.
2. **Create `apps/<category>/<app-id>/`** (or scaffold with `kense app init`) with the required layout:

   ```text
   apps/<category>/<app-id>/
   ├── k.kcl                        # toolchain { version = "0.9.3" }, zero vendor/
   ├── store.json                   # Bilingual zh/en name, tagline, description, tags
   ├── src/main.k                   # Pure-K KAP v1 implementation + requires/ensures proofs
   └── package/
       ├── manifest.json            # kense-os.app.v2, kense-os.kap.v1, real Ed25519 publisher
       ├── capabilities.json        # kense-os.capabilities.v1 typed actions & examples
       ├── features.json            # kense-os.features.v1 feature-to-action-to-test map
       ├── permissions.json         # kense-os.permissions.v1 explicit permission list
       ├── schemas/*.json           # Local closed JSON Schema 2020-12 definitions
       ├── tests/conformance.json   # kense-os.conformance.v1 executable input/output vectors
       └── docs/{user.md,agent.md}  # Human and AI Agent operating guides
   ```

3. **Run all verification gates before opening a PR:**

   ```sh
   make check
   ```

### Admission Requirements Enforced Automatically

- **Real publisher identity**: `manifest.publisher` must be a valid 64-char lowercase hex Ed25519 public key; all-zero placeholder keys are rejected by `build-catalog.mjs` (use `--allow-unsigned` only during local development).
- **Complete traceability**: every declared action must be referenced by `features.json`, have local input/output JSON Schemas, and be covered by at least one executable test in `tests/conformance.json`.
- **Native K formal proofs**: `src/main.k` must declare meaningful `requires`/`ensures` contracts that pass `k verify src/main.k --solver builtin --stats` with zero counterexamples, vacuous proofs, or unknown results.
- **Live 8-frame KAP v1 conformance**: `scripts/verify-apps.mjs` compiles `src/main.k` and executes `kap.hello` → `kap.describe` → `kap.health` → `kap.state` → `kap.events` → `kap.validate` → `kap.invoke` → `kap.shutdown` against every conformance case.

## Verification & Make Targets

| Command | What It Checks / Does |
| :--- | :--- |
| `make catalog` | Scans `apps/*/*/` and regenerates `web/src/generated/catalog.json` + `web/public/catalog.json` |
| `make check-catalog` | Fails if generated catalog artifacts are missing or out of date |
| `make verify-apps` | Runs `k verify`, `k build`, and real 8-frame KAP v1 conformance tests for every app under `apps/` |
| `make verify-server` | Runs `k verify server/main.k --solver builtin --stats` |
| `make build-server` | Compiles Pure-K static server to `build/kstore-server` |
| `make web-test` | Runs unit tests in `web/tests/*.test.ts` |
| `make web-build` | Runs `tsc -b` typechecking and Vite production bundle (`web/dist/`) |
| `make serve` | Builds `web/dist/` + `build/kstore-server` and serves on `http://127.0.0.1:4180` (`PORT=...` overrides) |
| `make check` | Runs all verification gates end to end |

## Deployment

- **GitHub Pages**: [.github/workflows/pages.yml](.github/workflows/pages.yml) builds `web/` with `KSTORE_BASE_PATH=/kstore/` (plus `dist/404.html` SPA fallback) and publishes to `https://kense-labs.github.io/kstore/`. Enable **Settings → Pages → Source: GitHub Actions** once in the repository settings.
- **Self-hosted Pure-K server**: build with `make web-build build-server` and run `./build/kstore-server --port 4180 --dir web/dist`.

## Further Reading & License

- [AGENTS.md](AGENTS.md) — Monorepo rules and verification contract for AI coding agents
- [CONTRIBUTING.md](CONTRIBUTING.md) — Checklist for submitting new Kense OS Subsystem apps
- [LICENSE](LICENSE) — Apache License 2.0
