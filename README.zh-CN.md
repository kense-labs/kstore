<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="web/public/assets/kstore-wordmark-dark.svg">
    <img src="web/public/assets/kstore-wordmark.svg" alt="KStore" width="320">
  </picture>
</p>

<p align="center">
  <b>面向 Kense OS 子系统（KRun + KNix + KAP v1）的 AI Native 应用 Monorepo 与 KStack 风格应用商店。</b>
</p>

<p align="center">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-Apache--2.0-blue.svg" alt="License: Apache-2.0"></a>
  <a href="https://github.com/kense-labs/kstore/actions/workflows/ci.yml"><img src="https://github.com/kense-labs/kstore/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <img src="https://img.shields.io/badge/language-Pure--K%200.9.3-1a1a1a.svg" alt="Pure-K 0.9.3">
  <img src="https://img.shields.io/badge/protocol-KAP%20v1-15803d.svg" alt="KAP v1">
</p>

<p align="center">
  <a href="README.md">English</a> | 简体中文
</p>

---

## 项目定位

KStore 是统一存放、验证并发布 **Kense OS 子系统**（`KRun + KNix + KAP v1`）**AI Native 纯 K 应用**的 Monorepo。

本仓库收录的所有应用均同时面向人类用户与智能体设计：通过显式声明、受 JSON Schema 约束的 **Kense Application Protocol v1（`kense-os.kap.v1`）** 语义接口执行，而不依赖屏幕截图或脆弱的模拟点击。仓库将应用源码目录（`apps/`）、自动准入与编目脚本（`scripts/`）、KStack 同源风格前端商店（`web/`）以及纯 K 静态服务器（`server/`）集成在一起。

> **当前状态**：`apps/` 已建立 10 个标准分类目录，**不包含任何占位或演示玩具应用**。编目校验、原生形式化证明门禁、KAP v1 一致性测试运行器及商店前端均已就绪，可直接接入真实应用。

## 整体架构

```mermaid
flowchart LR
  apps["apps/&lt;category&gt;/&lt;app-id&gt;/<br/>纯 K 源码 + KAP v1 包描述"] --> build["scripts/build-catalog.mjs<br/>Schema 与发布者身份校验"]
  apps --> verify["scripts/verify-apps.mjs<br/>k verify + k build + 8 帧 KAP 实测"]
  build --> cat["web/src/generated/catalog.json<br/>web/public/catalog.json"]
  cat --> web["web/（React 19 + Zeron 视觉）<br/>KStack 48px 工作区壳层"]
  web --> dist["web/dist/"]
  dist --> srv["server/main.k（纯 K 服务器）<br/>http://127.0.0.1:4180"]
  dist --> pages["GitHub Pages<br/>kense-labs.github.io/kstore/"]
  apps -. "kense package build / approval / install" .-> os["Kense OS 子系统<br/>KRun + KNix + 桌面审批"]
```

- **单一数据源**：前端不手写静态应用列表。`scripts/build-catalog.mjs` 直接扫描 `categories.json` 与 `apps/*/*/`，同步产出前端目录数据与对外公开的 `/catalog.json` 机器索引。
- **失败关闭（Fail-Closed）准入**：全零占位发布者密钥、缺失 Schema、孤立动作或未覆盖测试的功能会在 `build-catalog.mjs` 阶段直接失败；反例、未知证明或空证明会在 `verify-apps.mjs` 阶段直接拦截。
- **与 KStack 保持一致的视觉体验**：完整沿用 KStack 的 Zeron 浅/深色语义色板、48px 左侧 `ActivityBar`、44px 顶栏、可折叠分类侧边栏、12px 圆角白色内容面板、`⌘K` 快速跳转面板、中英双语切换与 `QuickStartEmpty` 空态引导。

## 快速开始

### 环境要求

- **K 编译器** `0.9.3+`（`k --version`）—— 用于编译与验证 `server/main.k` 及 `apps/` 下的纯 K 应用
- **Node.js** `22+` 与 **npm** —— 用于目录校验与构建 `web/`
- **Make** —— 用于一键执行校验、构建与本地启动

### 本地运行

```sh
git clone git@github.com:kense-labs/kstore.git
cd kstore

# 安装前端依赖
make web-install

# 运行全量验证门禁（目录校验、应用验证、纯 K 服务器 k verify、前端单测与构建）
make check

# 使用纯 K 静态服务器启动生产构建产物
make serve
```

`make serve` 成功启动后将输出：

```text
KStore serving http://127.0.0.1:4180/ (root: .../kstore/web/dist)
```

浏览器访问 `http://127.0.0.1:4180/` 即可查看应用商店，访问 `http://127.0.0.1:4180/catalog.json` 可获取机器可读索引。如需前端热更新开发，请运行 `make web-dev`。

## 仓库目录结构

```text
kstore/
├── categories.json             # 10 大标准分类定义（中英文名称、简介与图标）
├── apps/<category>/<app-id>/   # 按分类存放的真实纯 K KAP v1 应用
├── scripts/
│   ├── build-catalog.mjs       # 校验 KAP 元数据并生成 catalog.json
│   └── verify-apps.mjs         # 执行 k verify、k build 与 8 帧 KAP v1 一致性实测
├── server/
│   ├── k.kcl                   # 纯 K 服务器包清单（零外部依赖）
│   └── main.k                  # 纯 K 静态 HTTP 服务器（SPA 回退 + realpath 目录隔离）
├── web/                        # KStack 风格 React 19 + TypeScript + Tailwind 4 前端
│   ├── src/                    # Zeron Token、ActivityBar、侧边栏、⌘K 面板与页面
│   ├── public/assets/          # KStore 浅/深色 Wordmark 与图标
│   └── tests/                  # 目录与筛选单元测试
├── .github/workflows/
│   ├── ci.yml                  # PR / 推送时执行目录校验、单测与构建
│   └── pages.yml               # 自动构建并发布至 GitHub Pages（KSTORE_BASE_PATH=/kstore/）
├── Makefile                    # 统一校验、构建与本地启动命令
├── AGENTS.md                   # 面向编程 Agent 的仓库规范与验证要求
└── CONTRIBUTING.md             # 贡献与新应用提交流程说明
```

## 应用分类

仓库按 [categories.json](categories.json) 维护 10 个标准分类目录：

| 分类 | 目录 | 覆盖范围 |
| :--- | :--- | :--- |
| **办公 (Office)** | `apps/office/` | 文档处理、电子表格、演示文稿与日常办公协同 |
| **游戏 (Games)** | `apps/games/` | 互动游戏、对弈引擎、桌面规则系统与实时模拟 |
| **工具 (Tools)** | `apps/tools/` | 文件转换、格式编解码、定时调度与系统辅助工具 |
| **金融 (Finance)** | `apps/finance/` | 财务核算、行情研究、量化回测与仓位风控 |
| **研发 (Developer)** | `apps/dev/` | 代码审查、协议调试、依赖治理与发布流水线 |
| **智能体 (AI & Agents)** | `apps/ai/` | 多智能体协同、提示词工程、知识检索与模型评测 |
| **数据 (Data)** | `apps/data/` | 离线数据剖析、结构化清洗、统计分析与可视化 |
| **安全 (Security)** | `apps/security/` | 摘要加密校验、访问策略审计、敏感扫描与合规巡检 |
| **媒体 (Media)** | `apps/media/` | 图像编辑、音视频处理、矢量制图与多模态创作 |
| **教育 (Education)** | `apps/education/` | 文献阅读、科学计算、交互式教学与知识管理 |

## 接入真实 AI Native 应用

人类开发者与编程 Agent 遵循完全一致的入库规范：

1. **确定分类与标识**：从 `categories.json` 选择分类，应用 ID 必须匹配 `^[a-z0-9][a-z0-9-]{0,23}$`。
2. **创建 `apps/<category>/<app-id>/`**（也可通过 `kense app init` 初始化），保持以下标准结构：

   ```text
   apps/<category>/<app-id>/
   ├── k.kcl                        # toolchain { version = "0.9.3" }，禁止 vendor/
   ├── store.json                   # 中英双语名称、简介、标签与关联子系统
   ├── src/main.k                   # 纯 K KAP v1 实现 + requires/ensures 形式化契约
   └── package/
       ├── manifest.json            # kense-os.app.v2、kense-os.kap.v1 与真实 Ed25519 发布者公钥
       ├── capabilities.json        # kense-os.capabilities.v1 类型化动作与样例
       ├── features.json            # kense-os.features.v1 功能-动作-用例追踪表
       ├── permissions.json         # kense-os.permissions.v1 显式权限清单
       ├── schemas/*.json           # 本地封闭 JSON Schema 2020-12 定义
       ├── tests/conformance.json   # kense-os.conformance.v1 可执行输入输出测试向量
       └── docs/{user.md,agent.md}  # 人类与 AI Agent 双使用指南
   ```

3. **提交 PR 前运行全量门禁：**

   ```sh
   make check
   ```

### 自动强制执行的准入条件

- **真实发布者身份**：`manifest.publisher` 必须是合法的 64 位小写十六进制 Ed25519 公钥，全零占位公钥会被 `build-catalog.mjs` 拒绝（仅本地开发调试时可显式传入 `--allow-unsigned`）。
- **完整可追踪性**：每个已声明动作必须被 `features.json` 映射、具备本地输入输出 JSON Schema，且在 `tests/conformance.json` 中至少有一条可执行用例覆盖。
- **原生 K 形式化验证**：`src/main.k` 必须编写有意义的 `requires`/`ensures` 契约，并通过 `k verify src/main.k --solver builtin --stats`，要求反例、空证明与未知结果均为 0。
- **8 帧 KAP v1 实机一致性**：`scripts/verify-apps.mjs` 编译纯 K 二进制并对每条用例执行完整握手（`kap.hello` → `kap.describe` → `kap.health` → `kap.state` → `kap.events` → `kap.validate` → `kap.invoke` → `kap.shutdown`）。

## 验证与 Make 命令一览

| 命令 | 作用说明 |
| :--- | :--- |
| `make catalog` | 扫描 `apps/*/*/` 并重新生成 `web/src/generated/catalog.json` 与 `web/public/catalog.json` |
| `make check-catalog` | 校验已生成的目录索引是否缺失或过期 |
| `make verify-apps` | 对 `apps/` 下全部纯 K 应用执行 `k verify`、`k build` 与 8 帧 KAP v1 实机一致性测试 |
| `make verify-server` | 执行 `k verify server/main.k --solver builtin --stats` |
| `make build-server` | 将纯 K 静态服务器编译至 `build/kstore-server` |
| `make web-test` | 运行 `web/tests/*.test.ts` 单元测试 |
| `make web-build` | 执行 `tsc -b` 类型检查与 Vite 生产构建（输出至 `web/dist/`） |
| `make serve` | 构建前端与纯 K 服务器并监听 `http://127.0.0.1:4180`（可通过 `PORT=...` 覆盖端口） |
| `make check` | 一键串行执行全部准入与构建门禁 |

## 部署说明

- **GitHub Pages**：[.github/workflows/pages.yml](.github/workflows/pages.yml) 以 `KSTORE_BASE_PATH=/kstore/` 构建前端（自动生成 `dist/404.html` 以支持深链接回退）并发布至 `https://kense-labs.github.io/kstore/`。首次使用需在 GitHub 仓库 **Settings → Pages** 中将 Source 设为 **GitHub Actions**。
- **自托管纯 K 服务**：执行 `make web-build build-server` 后运行 `./build/kstore-server --port 4180 --dir web/dist`。

## 相关文档与协议

- [AGENTS.md](AGENTS.md) —— 面向编程 Agent 的目录规范与验证契约
- [CONTRIBUTING.md](CONTRIBUTING.md) —— 面向贡献者的新应用接入清单
- [LICENSE](LICENSE) —— Apache License 2.0
