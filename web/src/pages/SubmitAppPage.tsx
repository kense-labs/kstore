import { useState } from "react";
import { ExternalIcon } from "../components/Icons";
import { Badge, Button, CodeSnippet, PageHeader } from "../components/Primitives";
import { catalog, REPO_URL } from "../data/catalog";
import { useI18n } from "../i18n";

export function SubmitAppPage() {
  const { t, pick } = useI18n();
  const [category, setCategory] = useState("office");
  const [appId, setAppId] = useState("my-kap-app");

  const safeId = appId.trim().toLowerCase().replace(/[^a-z0-9-]/g, "-") || "my-kap-app";
  const idValid = /^[a-z0-9][a-z0-9-]{0,23}$/.test(safeId);

  const scaffoldCmd = `git clone git@github.com:kense-labs/kstore.git
cd kstore
mkdir -p apps/${category}/${safeId}/{src,package/schemas,package/tests,package/docs}

# Verify contracts, build binary, run KAP v1 conformance tests & rebuild catalog
make check`;

  const storeJsonSnippet = JSON.stringify(
    {
      schema: "kense-store.app-meta.v1",
      id: safeId,
      category,
      featured: false,
      icon: catalog.categories.find((c) => c.id === category)?.icon ?? "grid",
      subsystem: "Kense OS Subsystem",
      tags: [category, "kap-v1", "pure-k"],
      maintainer: "your-github-handle",
      license: "Apache-2.0",
      status: "verified",
      name: { zh: "应用中文名", en: "Application Title" },
      tagline: { zh: "一句话说明应用价值", en: "One-line summary for humans and agents" },
      description: { zh: "详细说明能力边界与适用场景。", en: "Detailed description of capabilities and runtime guarantees." },
    },
    null,
    2,
  );

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={t("提交 AI Native 应用到 KStore", "Submit an AI-Native App to KStore")}
        description={t(
          "KStore 是面向人类开发者与编程 Agent 的开放 Monorepo。将符合 KAP v1 与原生形式化验证的纯 K 应用放入对应分类目录并提 PR 即可自动上架。",
          "KStore is an open monorepo for human developers and coding agents. Add a Pure-K KAP v1 package under its category directory and open a PR to publish.",
        )}
        extra={
          <a href={`${REPO_URL}/pulls`} target="_blank" rel="noreferrer" className="no-underline">
            <Button size="sm" variant="primary">
              <span>{t("前往 GitHub 提 PR", "Open PR on GitHub")}</span>
              <ExternalIcon size={13} />
            </Button>
          </a>
        }
      />

      <div className="kstore-tray">
        <div className="flex flex-col gap-4 rounded-xl border border-border-subtle bg-surface-floating p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="m-0 text-sm font-semibold text-fg-default">
              {t("交互式路径与元数据生成器", "Interactive Monorepo Scaffold Helper")}
            </h2>
            <Badge variant="dot" status={idValid ? "success" : "danger"}>
              {idValid ? `apps/${category}/${safeId}/` : t("ID 须匹配 ^[a-z0-9][a-z0-9-]{0,23}$", "Invalid KAP ID")}
            </Badge>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="submit-category" className="text-xs font-medium text-fg-default">
                {t("选择应用分类", "Target Category")}
              </label>
              <div className="flex flex-wrap gap-1.5" id="submit-category">
                {catalog.categories.map((cat) => (
                  <Button
                    key={cat.id}
                    size="xs"
                    variant={category === cat.id ? "primary" : "tertiary"}
                    onClick={() => setCategory(cat.id)}
                  >
                    {pick(cat.name)}
                  </Button>
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="submit-appid" className="text-xs font-medium text-fg-default">
                {t("应用 ID（小写字母、数字、短横线，最长 24 字符）", "App ID (lowercase a-z, 0-9, hyphen, <= 24 chars)")}
              </label>
              <input
                id="submit-appid"
                type="text"
                value={appId}
                onChange={(e) => setAppId(e.target.value)}
                className="h-8 rounded-md border border-border bg-surface-floating px-2.5 font-mono text-xs text-fg-default outline-none focus:border-brand"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
            <CodeSnippet label={t("终端脚手架与验收命令", "Scaffold & Verification Commands")} code={scaffoldCmd} />
            <CodeSnippet label={`apps/${category}/${safeId}/store.json`} code={storeJsonSnippet} />
          </div>
        </div>
      </div>

      <section className="grid grid-cols-1 gap-3 md:grid-cols-3">
        <div className="rounded-xl border border-border-subtle bg-surface-base p-4">
          <div className="text-xs font-semibold text-fg-default">
            {t("门禁 1 · 目录与 Schema 校验", "Gate 1 · Catalog & Schema Check")}
          </div>
          <p className="mt-1.5 mb-0 text-xs leading-5 text-fg-muted">
            {t(
              "`node scripts/build-catalog.mjs --check` 强制检查分类一致性、封闭 Schema、无孤立动作及用户/Agent 双文档。",
              "`node scripts/build-catalog.mjs --check` enforces category placement, closed schemas, zero orphan actions, and bilingual metadata.",
            )}
          </p>
        </div>
        <div className="rounded-xl border border-border-subtle bg-surface-base p-4">
          <div className="text-xs font-semibold text-fg-default">
            {t("门禁 2 · 原生形式化证明", "Gate 2 · Native K Formal Proofs")}
          </div>
          <p className="mt-1.5 mb-0 text-xs leading-5 text-fg-muted">
            {t(
              "`k verify src/main.k --solver builtin --stats` 必须零反例、零未知、零空证明通过领域不变量检查。",
              "`k verify src/main.k --solver builtin --stats` must pass with zero counterexamples, unknowns, or vacuous proofs.",
            )}
          </p>
        </div>
        <div className="rounded-xl border border-border-subtle bg-surface-base p-4">
          <div className="text-xs font-semibold text-fg-default">
            {t("门禁 3 · KAP v1 实机一致性", "Gate 3 · Real KAP v1 Conformance")}
          </div>
          <p className="mt-1.5 mb-0 text-xs leading-5 text-fg-muted">
            {t(
              "`node scripts/verify-apps.mjs` 编译纯 K 二进制并运行完整 8 帧 JSONL 握手验证全部测试向量。",
              "`node scripts/verify-apps.mjs` compiles the Pure-K binary and executes the full 8-frame JSONL handshake on every test vector.",
            )}
          </p>
        </div>
      </section>
    </div>
  );
}
