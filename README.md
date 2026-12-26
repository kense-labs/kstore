<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="web/public/assets/kstore-wordmark-dark.svg">
    <img src="web/public/assets/kstore-wordmark.svg" alt="KStore" width="320">
  </picture>
</p>

<p align="center">
  <b>The AI-Native Application Monorepo &amp; Store for the Kense OS Subsystem (KRun + KNix + KAP v1).</b>
</p>

<p align="center">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-Apache--2.0-blue.svg" alt="License: Apache-2.0"></a>
  <img src="https://img.shields.io/badge/language-Pure--K%200.9.3-1a1a1a.svg" alt="Pure-K 0.9.3">
  <img src="https://img.shields.io/badge/protocol-KAP%20v1-15803d.svg" alt="KAP v1">
</p>

<p align="center">
  English | <a href="README.zh-CN.md">简体中文</a>
</p>

KStore is the monorepo for all real AI-Native applications built for the **Kense OS Subsystem** (`KRun + KNix + KAP v1`), paired with a KStack-styled web storefront (`web/`) and a Pure-K static server (`server/`).

Applications live under `apps/<category>/<app-id>/` and are automatically validated and indexed into the website and `catalog.json` via `scripts/build-catalog.mjs`. No stub or placeholder applications are shipped in `apps/`.

## Application Categories

| Category | Directory | Scope |
| :--- | :--- | :--- |
| **Office (办公)** | `apps/office/` | Documents, spreadsheets, presentations & collaborative workflows |
| **Games (游戏)** | `apps/games/` | Interactive games, strategy engines, tabletop rules & simulations |
| **Tools (工具)** | `apps/tools/` | File conversion, encoding, scheduling & workspace utilities |
| **Finance (金融)** | `apps/finance/` | Accounting, market research, quantitative analysis & risk management |
| **Developer (研发)** | `apps/dev/` | Code analysis, protocol debugging, dependency & release tooling |
| **AI & Agents (智能体)** | `apps/ai/` | Multi-agent orchestration, prompt tooling, retrieval & evaluations |
| **Data (数据)** | `apps/data/` | Offline data profiling, ETL pipelines, statistics & analytics |
| **Security (安全)** | `apps/security/` | Cryptographic verification, access policy audit & compliance |
| **Media (媒体)** | `apps/media/` | Image, audio, video, vector design & multimodal creation |
| **Education (教育)** | `apps/education/` | Scientific computing, literature research & interactive learning |

## Quick Start

```sh
# 1. Scan apps/*/* and generate/check catalog.json
make catalog

# 2. Verify all Pure-K KAP v1 applications under apps/ (k verify + conformance)
make verify-apps

# 3. Install web dependencies, run tests and production build
make web-install
make web-test
make web-build

# 4. Serve the built KStore site with the Pure-K static server (http://127.0.0.1:4180)
make serve
```

Run the full verification gate:

```sh
make check
```
