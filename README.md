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

KStore is a monorepo holding AI-Native **Pure-K** applications built for the **Kense OS Subsystem** (`KRun + KNix + KAP v1`), paired with a KStack-styled web storefront (`web/`) and a Pure-K static server (`server/`).

Every application in `apps/<category>/<app-id>/` ships:
- Pure-K source (`src/main.k`) implementing the `kense-os.kap.v1` JSONL control handshake with native `requires`/`ensures` formal verification contracts (`k verify --solver builtin --stats`).
- Complete KAP v1 package metadata (`manifest.json`, `capabilities.json`, `features.json`, `permissions.json`, closed JSON Schema 2020-12 definitions, `tests/conformance.json`, and `docs/{user,agent}.md`).
- Bilingual `store.json` catalog metadata automatically compiled into the KStore storefront and machine-readable `catalog.json`.

## Application Categories

| Category | Directory | Included Pure-K KAP v1 Applications |
| :--- | :--- | :--- |
| **Office (办公)** | `apps/office/` | [`brief-kit`](apps/office/brief-kit), [`sheet-calc`](apps/office/sheet-calc) |
| **Games (游戏)** | `apps/games/` | [`chess-eval`](apps/games/chess-eval), [`dice-forge`](apps/games/dice-forge) |
| **Tools (工具)** | `apps/tools/` | [`text-craft`](apps/tools/text-craft), [`cron-pulse`](apps/tools/cron-pulse) |
| **Finance (金融)** | `apps/finance/` | [`ledger-math`](apps/finance/ledger-math), [`risk-gauge`](apps/finance/risk-gauge) |
| **Developer (研发)** | `apps/dev/` | [`json-lens`](apps/dev/json-lens), [`semver-gate`](apps/dev/semver-gate) |
| **AI & Agents (智能体)** | `apps/ai/` | [`prompt-lint`](apps/ai/prompt-lint), [`kap-probe`](apps/ai/kap-probe) |
| **Data (数据)** | `apps/data/` | [`csv-pulse`](apps/data/csv-pulse), [`stats-kit`](apps/data/stats-kit) |
| **Security (安全)** | `apps/security/` | [`digest-seal`](apps/security/digest-seal), [`cidr-guard`](apps/security/cidr-guard) |

## Quick Start

```sh
# 1. Regenerate & validate catalog from apps/*/*
make catalog

# 2. Run k verify, compile all 16 Pure-K apps, and execute real KAP v1 conformance tests
make verify-apps

# 3. Install web dependencies and run tests + production build
make web-install
make web-test
make web-build

# 4. Serve the built KStore site with the Pure-K static server (http://127.0.0.1:4180)
make serve
```

Run the entire verification gate (`catalog`, `verify-apps`, `verify-server`, `web-test`, `web-build`):

```sh
make check
```
