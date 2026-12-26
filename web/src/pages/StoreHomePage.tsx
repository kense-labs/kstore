import { useState } from "react";
import { Link } from "react-router-dom";
import { AppCard } from "../components/AppCard";
import { AppDetailDrawer } from "../components/AppDetailDrawer";
import type { DetailTabKey } from "../components/AppDetailPanel";
import { CategoryIcon, ChevronRightIcon } from "../components/Icons";
import { Badge, Button, CodeSnippet, MetricCard, PageHeader } from "../components/Primitives";
import { catalog, type StoreApp } from "../data/catalog";
import { useI18n } from "../i18n";

export function StoreHomePage() {
  const { t, pick } = useI18n();
  const [drawer, setDrawer] = useState<{ app: StoreApp; tab: DetailTabKey } | null>(null);
  const featuredApps = catalog.apps.filter((a) => a.featured);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={t("KStore 应用商店", "KStore Application Catalog")}
        description={t(
          "Kense OS 子系统（KRun + KNix + KAP v1）官方 AI Native 纯 K 应用 Monorepo，按办公、游戏、工具、金融、研发、智能体、数据与安全分类治理。",
          "Official Pure-K AI-Native application monorepo for the Kense OS Subsystem (KRun + KNix + KAP v1), organized across Office, Games, Tools, Finance, Developer, AI, Data, and Security.",
        )}
        extra={
          <>
            <Link to="/apps" className="no-underline">
              <Button size="sm" variant="secondary">
                {t("浏览全部应用", "Browse All Apps")}
              </Button>
            </Link>
            <Link to="/submit" className="no-underline">
              <Button size="sm" variant="primary">
                {t("提交应用", "Submit App")}
              </Button>
            </Link>
          </>
        }
      />

      {/* Metric strip matching KStack Dashboard / McpPage */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <MetricCard
          label={t("已收录 AI Native 应用", "Verified AI-Native Apps")}
          value={catalog.stats.totalApps}
          meta="Pure-K 0.9.3"
        />
        <MetricCard
          label={t("标准应用分类", "App Categories")}
          value={catalog.stats.totalCategories}
          meta={t("办公·游戏·工具·金融等", "Office · Games · Finance...")}
        />
        <MetricCard
          label={t("KAP v1 语义动作", "KAP v1 Semantic Actions")}
          value={catalog.stats.totalActions}
          meta={`${catalog.stats.totalConformanceCases} ${t("一致性用例", "conformance cases")}`}
          tone="positive"
        />
        <MetricCard
          label={t("原生形式化证明契约", "Formal Proof Contracts")}
          value={catalog.stats.totalFormalContracts}
          meta="k verify --solver builtin"
          tone="positive"
        />
      </div>

      {/* Category Directory Tray (Zeron radius-16 Container tray wrapping radius-12 cards) */}
      <section>
        <div className="kstore-section-head">
          <div className="flex items-center gap-2">
            <h2>{t("按场景分类探索", "Browse by Category")}</h2>
            <Badge color="gray">{catalog.categories.length}</Badge>
          </div>
          <Link to="/apps" className="inline-flex items-center gap-1 text-xs font-medium text-fg-brand no-underline hover:underline">
            <span>{t("查看全部", "View all")}</span>
            <ChevronRightIcon size={13} />
          </Link>
        </div>
        <div className="kstore-tray">
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
            {catalog.categories.map((cat) => (
              <Link
                key={cat.id}
                to={`/categories/${cat.id}`}
                className="group flex flex-col justify-between gap-2.5 rounded-xl border border-border-subtle bg-surface-floating p-3.5 no-underline shadow-raised transition-colors hover:border-border"
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border-subtle bg-surface-base text-fg-default">
                    <CategoryIcon name={cat.icon} size={16} />
                  </span>
                  <Badge color={cat.badgeColor} className="font-mono">
                    {cat.appCount} {t("款", "apps")}
                  </Badge>
                </div>
                <div>
                  <div className="flex items-center justify-between gap-1 text-sm font-semibold text-fg-default group-hover:underline">
                    <span>{pick(cat.name)}</span>
                    <ChevronRightIcon size={14} className="text-fg-subtle transition-transform group-hover:translate-x-0.5" />
                  </div>
                  <div className="mt-0.5 text-xs text-fg-muted">{pick(cat.short)}</div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Apps Grid */}
      <section>
        <div className="kstore-section-head">
          <div className="flex items-center gap-2">
            <h2>{t("官方精选应用", "Featured AI-Native Apps")}</h2>
            <Badge variant="dot" status="success">
              {t("全部通过 KAP v1 与形式化验证", "KAP v1 + k verify passed")}
            </Badge>
          </div>
          <Link to="/featured" className="inline-flex items-center gap-1 text-xs font-medium text-fg-brand no-underline hover:underline">
            <span>{t("全部精选", "All featured")}</span>
            <ChevronRightIcon size={13} />
          </Link>
        </div>
        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 xl:grid-cols-3">
          {featuredApps.map((app) => (
            <AppCard
              key={app.id}
              app={app}
              onInspect={(a) => setDrawer({ app: a, tab: "overview" })}
              onTry={(a) => setDrawer({ app: a, tab: "actions" })}
            />
          ))}
        </div>
      </section>

      {/* Kense OS Subsystem Quickstart Tray */}
      <section>
        <div className="kstore-section-head">
          <h2>{t("Kense OS 子系统与 Monorepo 快速上手", "Kense OS Subsystem & Monorepo Quickstart")}</h2>
          <Link to="/protocol" className="inline-flex items-center gap-1 text-xs font-medium text-fg-brand no-underline hover:underline">
            <span>{t("阅读 KAP v1 协议", "Read KAP v1 spec")}</span>
            <ChevronRightIcon size={13} />
          </Link>
        </div>
        <div className="kstore-tray">
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
            <div className="flex flex-col gap-2 rounded-xl border border-border-subtle bg-surface-floating p-4">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-fg-default">
                  {t("1. 克隆并校验全量应用", "1. Clone & Verify Monorepo")}
                </span>
                <Badge color="gray" className="font-mono">Pure-K</Badge>
              </div>
              <p className="m-0 text-xs text-fg-muted">
                {t(
                  "一条命令完成全部应用的原生形式化验证（k verify）、二进制编译与 KAP v1 一致性测试。",
                  "Formally verify every Pure-K app with `k verify`, compile binaries, and run all KAP v1 conformance vectors.",
                )}
              </p>
              <CodeSnippet code={"git clone git@github.com:kense-labs/kstore.git\ncd kstore && make verify-apps"} />
            </div>

            <div className="flex flex-col gap-2 rounded-xl border border-border-subtle bg-surface-floating p-4">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-fg-default">
                  {t("2. 打包并在桌面审批", "2. Package & Desktop Approve")}
                </span>
                <Badge color="blue" className="font-mono">KAP-07</Badge>
              </div>
              <p className="m-0 text-xs text-fg-muted">
                {t(
                  "通过 Kense CLI 提交离线查询包并在「系统设置 → 应用审批」核对发布者、摘要与动作清单。",
                  "Submit the signed `.kapp` via Kense CLI and approve publisher, SHA-256 digest, and actions in System Settings.",
                )}
              </p>
              <CodeSnippet code={"kense approval request build/ledger-math.kapp --json\nkense app install build/ledger-math.kapp --json"} />
            </div>

            <div className="flex flex-col gap-2 rounded-xl border border-border-subtle bg-surface-floating p-4">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-fg-default">
                  {t("3. 供人类与 Agent 语义调用", "3. Semantic Invoke for Humans & Agents")}
                </span>
                <Badge color="emerald" className="font-mono">KRun+KNix</Badge>
              </div>
              <p className="m-0 text-xs text-fg-muted">
                {t(
                  "每个调用在独立离线 KNix 进程中校验 Schema 与返回值，无需截图或坐标模拟。",
                  "Every call runs inside an isolated offline KNix process with strict JSON Schema validation and zero UI scraping.",
                )}
              </p>
              <CodeSnippet code={"kense app invoke ledger-math finance.split_even \\\n  --input '{\"totalCents\":1000,\"parts\":3}' --json"} />
            </div>
          </div>
        </div>
      </section>

      <AppDetailDrawer
        app={drawer?.app ?? null}
        initialTab={drawer?.tab ?? "overview"}
        onClose={() => setDrawer(null)}
      />
    </div>
  );
}
