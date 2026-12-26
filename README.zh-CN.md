<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="web/public/assets/kstore-wordmark-dark.svg">
    <img src="web/public/assets/kstore-wordmark.svg" alt="KStore" width="320">
  </picture>
</p>

<p align="center">
  <b>面向 Kense OS 子系统（KRun + KNix + KAP v1）的 AI Native 应用 Monorepo 与应用商店。</b>
</p>

<p align="center">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-Apache--2.0-blue.svg" alt="License: Apache-2.0"></a>
  <img src="https://img.shields.io/badge/language-Pure--K%200.9.3-1a1a1a.svg" alt="Pure-K 0.9.3">
  <img src="https://img.shields.io/badge/protocol-KAP%20v1-15803d.svg" alt="KAP v1">
</p>

<p align="center">
  <a href="README.md">English</a> | 简体中文
</p>

KStore 是统一存放 **Kense OS 子系统** AI Native 纯 K 应用的 Monorepo，配套采用与 **KStack** 一致的 Zeron 视觉与 48px 工作区壳层构建的应用商店网站（`web/`）以及纯 K 静态服务器（`server/`）。

每个收录在 `apps/<category>/<app-id>/` 的应用均包含：
- 纯 K 源码（`src/main.k`）：实现完整 8 帧 `kense-os.kap.v1` JSONL 协议，并附带通过 `k verify --solver builtin --stats` 验证的 `requires`/`ensures` 形式化契约。
- 完整 KAP v1 包描述文件：`manifest.json`、`capabilities.json`、`features.json`、`permissions.json`、封闭 JSON Schema 2020-12、`tests/conformance.json` 与人类/Agent 双文档 `docs/{user,agent}.md`。
- 双语商店元数据 `store.json`：由 `scripts/build-catalog.mjs` 自动汇总并生成前端与 `catalog.json` 索引。

## 应用分类

| 分类 | 目录 | 收录的纯 K KAP v1 应用 |
| :--- | :--- | :--- |
| **办公 (Office)** | `apps/office/` | [`brief-kit`](apps/office/brief-kit)（公文与纪要摘要）、[`sheet-calc`](apps/office/sheet-calc)（表格公式求值） |
| **游戏 (Games)** | `apps/games/` | [`chess-eval`](apps/games/chess-eval)（棋局引擎与评分）、[`dice-forge`](apps/games/dice-forge)（桌游与规则引擎） |
| **工具 (Tools)** | `apps/tools/` | [`text-craft`](apps/tools/text-craft)（文本编解码工坊）、[`cron-pulse`](apps/tools/cron-pulse)（调度表达式解析） |
| **金融 (Finance)** | `apps/finance/` | [`ledger-math`](apps/finance/ledger-math)（复利与账务精算）、[`risk-gauge`](apps/finance/risk-gauge)（风控与仓位计算） |
| **研发 (Developer)** | `apps/dev/` | [`json-lens`](apps/dev/json-lens)（JSON 结构校验器）、[`semver-gate`](apps/dev/semver-gate)（版本与依赖门禁） |
| **智能体 (AI & Agents)** | `apps/ai/` | [`prompt-lint`](apps/ai/prompt-lint)（提示词与令牌审计）、[`kap-probe`](apps/ai/kap-probe)（KAP 协议质检仪） |
| **数据 (Data)** | `apps/data/` | [`csv-pulse`](apps/data/csv-pulse)（表格数据剖析）、[`stats-kit`](apps/data/stats-kit)（描述统计工具包） |
| **安全 (Security)** | `apps/security/` | [`digest-seal`](apps/security/digest-seal)（摘要与口令核验）、[`cidr-guard`](apps/security/cidr-guard)（网段与访问守卫） |

## 快速开始

```sh
# 1. 从 apps/*/* 扫描并生成/校验 catalog.json
make catalog

# 2. 对全部 16 个纯 K 应用执行 k verify 形式化验证、编译与 KAP v1 实机一致性测试
make verify-apps

# 3. 安装前端依赖、执行单元测试与生产构建
make web-install
make web-test
make web-build

# 4. 使用纯 K 静态服务器在本地启动 KStore 网站（http://127.0.0.1:4180）
make serve
```

一键运行全部门禁校验：

```sh
make check
```
