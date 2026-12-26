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

KStore 是统一存放所有面向 **Kense OS 子系统** 构建的真实 AI Native 应用的 Monorepo，配套采用与 **KStack** 一致的 Zeron 视觉与 48px 工作区壳层构建的应用商店网站（`web/`）以及纯 K 静态服务器（`server/`）。

所有应用按分类存放在 `apps/<category>/<app-id>/`，由 `scripts/build-catalog.mjs` 自动执行 KAP v1 结构校验并编目生成网站目录与 `catalog.json`（默认拒绝全零占位发布者密钥，仓库内不塞入占位样例应用）。

## 应用分类

| 分类 | 目录 | 定位 |
| :--- | :--- | :--- |
| **办公 (Office)** | `apps/office/` | 文档处理、电子表格、演示文稿与日常办公协同 |
| **游戏 (Games)** | `apps/games/` | 互动游戏、对弈引擎、桌面规则系统与实时模拟 |
| **工具 (Tools)** | `apps/tools/` | 文件转换、格式编解码、定时调度与系统辅助工具 |
| **金融 (Finance)** | `apps/finance/` | 财务核算、行情研究、量化回测与仓位风控 |
| **研发 (Developer)** | `apps/dev/` | 代码审查、协议调试、依赖治理与发布流水线 |
| **智能体 (AI & Agents)** | `apps/ai/` | 多智能体协同、提示词工程、知识检索与模型评测 |
| **数据 (Data)** | `apps/data/` | 离线数据剖析、结构化清洗、统计分析与可视化 |
| **安全 (Security)** | `apps/security/` | 摘要加密校验、访问策略审计与合规巡检 |
| **媒体 (Media)** | `apps/media/` | 图像编辑、音视频处理、矢量制图与多模态创作 |
| **教育 (Education)** | `apps/education/` | 文献阅读、科学计算、交互式教学与知识管理 |

## 快速开始

```sh
# 1. 从 apps/*/* 扫描并生成/校验 catalog.json
make catalog

# 2. 对 apps/ 下全部纯 K 应用执行 k verify 形式化验证、编译与 KAP v1 实机一致性测试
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
