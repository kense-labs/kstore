import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { ExternalIcon } from "../components/Icons";
import { Badge, Button, CodeSnippet, PageHeader } from "../components/Primitives";
import { catalog, getCategoryById, REPO_URL } from "../data/catalog";
import { useI18n } from "../i18n";

export function SubmitAppPage() {
  const { t, pick } = useI18n();
  const [searchParams] = useSearchParams();
  const initialCat = searchParams.get("category");
  const [category, setCategory] = useState(
    initialCat && getCategoryById(initialCat) ? initialCat : catalog.categories[0]?.id ?? "office",
  );
  const [appId, setAppId] = useState("");

  const cleaned = appId.trim().toLowerCase().replace(/[^a-z0-9-]/g, "-");
  const displayId = cleaned || "<app-id>";
  const idValid = cleaned.length === 0 || /^[a-z0-9][a-z0-9-]{0,23}$/.test(cleaned);

  const scaffoldCmd = `git clone git@github.com:kense-labs/kstore.git
cd kstore
kense app init apps/${category}/${displayId} --json

# Run formal verification, KAP v1 conformance tests & catalog build
make check`;

  const storeJsonSnippet = JSON.stringify(
    {
      schema: "kense-store.app-meta.v1",
      id: displayId,
      category,
      featured: false,
      icon: catalog.categories.find((c) => c.id === category)?.icon ?? "grid",
      subsystem: "Kense OS Subsystem",
      tags: [category],
      maintainer: "<github-org-or-handle>",
      license: "Apache-2.0",
      status: "verified",
      name: { zh: "<中文名称>", en: "<English Name>" },
      tagline: { zh: "<一句话定位>", en: "<One-line tagline>" },
      description: { zh: "<完整功能说明>", en: "<Full application description>" },
    },
    null,
    2,
  );

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={t("提交 AI Native 应用到 KStore", "Submit an AI-Native App to KStore")}
        description={t(
          "KStore 是存放所有 Kense OS 子系统 AI Native 应用的 Monorepo。仅接收完整可用、通过 KAP v1 与原生形式化验证的真实应用。",
          "KStore is the monorepo for all AI-Native applications built for the Kense OS Subsystem. Only real, KAP v1 compliant, formally verified apps are accepted.",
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
              {t("目录归属与提交流程", "Category Path & Submission Scaffold")}
            </h2>
            <Badge variant="dot" status={idValid ? "success" : "danger"}>
              {idValid ? `apps/${category}/${displayId}/` : t("ID 须匹配 ^[a-z0-9][a-z0-9-]{0,23}$", "Invalid KAP ID")}
            </Badge>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="submit-category" className="text-xs font-medium text-fg-default">
                {t("目标分类（10 个标准分类）", "Target Category (10 standard categories)")}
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
                placeholder="<app-id>"
                onChange={(e) => setAppId(e.target.value)}
                className="h-8 rounded-md border border-border bg-surface-floating px-2.5 font-mono text-xs text-fg-default outline-none placeholder:text-fg-subtle focus:border-brand"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
            <CodeSnippet label={t("脚手架与门禁命令", "Scaffold & Verification Commands")} code={scaffoldCmd} />
            <CodeSnippet label={`apps/${category}/${displayId}/store.json`} code={storeJsonSnippet} />
          </div>
        </div>
      </div>

      <section className="grid grid-cols-1 gap-3 md:grid-cols-3">
        <div className="rounded-xl border border-border-subtle bg-surface-base p-4">
          <div className="text-xs font-semibold text-fg-default">
            {t("门禁 1 · 真实身份与 Schema 校验", "Gate 1 · Real Identity & Schema Check")}
          </div>
          <p className="mt-1.5 mb-0 text-xs leading-5 text-fg-muted">
            {t(
              "`node scripts/build-catalog.mjs --check` 拒绝全零占位发布者公钥，强制核验分类目录、封闭 JSON Schema 与双语元数据。",
              "`node scripts/build-catalog.mjs --check` rejects placeholder all-zero publisher keys and validates category layout, closed schemas, and bilingual metadata.",
            )}
          </p>
        </div>
        <div className="rounded-xl border border-border-subtle bg-surface-base p-4">
          <div className="text-xs font-semibold text-fg-default">
            {t("门禁 2 · 原生形式化证明", "Gate 2 · Native K Formal Proofs")}
          </div>
          <p className="mt-1.5 mb-0 text-xs leading-5 text-fg-muted">
            {t(
              "`k verify src/main.k --solver builtin --stats` 必须零反例、零未知、零空证明通过领域契约验证。",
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
              "`node scripts/verify-apps.mjs` compiles the Pure-K binary and executes the full 8-frame JSONL handshake on every conformance case.",
            )}
          </p>
        </div>
      </section>
    </div>
  );
}
