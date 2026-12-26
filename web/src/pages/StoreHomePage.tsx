import { useState } from "react";
import { Link } from "react-router-dom";
import { AppCard } from "../components/AppCard";
import { AppDetailDrawer } from "../components/AppDetailDrawer";
import { CategoryIcon, ChevronRightIcon, GridIcon } from "../components/Icons";
import { Badge, Button, CodeSnippet, MetricCard, PageHeader } from "../components/Primitives";
import { QuickStartEmpty } from "../components/QuickStartEmpty";
import { catalog, type StoreApp } from "../data/catalog";
import { useI18n } from "../i18n";

export function StoreHomePage() {
  const { t, pick } = useI18n();
  const [selectedApp, setSelectedApp] = useState<StoreApp | null>(null);
  const featuredApps = catalog.apps.filter((a) => a.featured);
  const displayApps = featuredApps.length > 0 ? featuredApps : catalog.apps;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={t("KStore 应用商店", "KStore Application Catalog")}
        description={t(
          "Kense OS 子系统（KRun + KNix + KAP v1）AI Native 应用 Monorepo，按办公、游戏、工具、金融、研发、智能体、数据、安全、媒体与教育分类管理。",
          "AI-Native application monorepo for the Kense OS Subsystem (KRun + KNix + KAP v1), organized across Office, Games, Tools, Finance, Developer, AI, Data, Security, Media, and Education.",
        )}
        extra={
          <>
            <Link to="/protocol" className="no-underline">
              <Button size="sm" variant="secondary">
                {t("KAP v1 协议", "KAP v1 Spec")}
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

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <MetricCard
          label={t("已上架应用", "Published Apps")}
          value={catalog.stats.totalApps}
          meta="apps/<category>/<id>"
        />
        <MetricCard
          label={t("应用分类", "Categories")}
          value={catalog.stats.totalCategories}
          meta={t("办公·游戏·工具·金融等", "Office · Games · Tools · Finance...")}
        />
        <MetricCard
          label={t("已验证 KAP 动作", "Verified KAP Actions")}
          value={catalog.stats.totalActions}
          meta={`${catalog.stats.totalConformanceCases} ${t("一致性用例", "conformance cases")}`}
          tone={catalog.stats.totalActions > 0 ? "positive" : "default"}
        />
        <MetricCard
          label={t("形式化证明契约", "Formal Proof Contracts")}
          value={catalog.stats.totalFormalContracts}
          meta="k verify --solver builtin"
          tone={catalog.stats.totalFormalContracts > 0 ? "positive" : "default"}
        />
      </div>

      <section>
        <div className="kstore-section-head">
          <div className="flex items-center gap-2">
            <h2>{t("应用分类", "Categories")}</h2>
            <Badge color="gray">{catalog.categories.length}</Badge>
          </div>
          <Link to="/apps" className="inline-flex items-center gap-1 text-xs font-medium text-fg-brand no-underline hover:underline">
            <span>{t("查看全部", "View all")}</span>
            <ChevronRightIcon size={13} />
          </Link>
        </div>
        <div className="kstore-tray">
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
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
                    {cat.appCount} {t("款", cat.appCount === 1 ? "app" : "apps")}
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

      <section>
        <div className="kstore-section-head">
          <div className="flex items-center gap-2">
            <h2>{t("已上架 AI Native 应用", "Published AI-Native Applications")}</h2>
            {displayApps.length > 0 && (
              <Badge variant="dot" status="success">
                {t("通过 KAP v1 与形式化验证", "KAP v1 + k verify verified")}
              </Badge>
            )}
          </div>
          {displayApps.length > 0 && (
            <Link to="/apps" className="inline-flex items-center gap-1 text-xs font-medium text-fg-brand no-underline hover:underline">
              <span>{t("全部应用", "All apps")}</span>
              <ChevronRightIcon size={13} />
            </Link>
          )}
        </div>

        {displayApps.length === 0 ? (
          <QuickStartEmpty
            icon={<GridIcon size={20} />}
            title={t("等待接入真实 AI Native 应用", "Ready for Real AI-Native Applications")}
            description={t(
              "KStore 只收录面向 Kense OS 子系统构建、通过 KAP v1 一致性与原生形式化验证的真实应用，不填充任何占位样例。",
              "KStore only lists genuine Kense OS Subsystem applications that pass KAP v1 conformance and native K formal verification — no stub or placeholder apps.",
            )}
            steps={[
              {
                title: t("初始化 KAP v1 项目", "Scaffold KAP v1 Package"),
                detail: t(
                  "运行 `kense app init` 创建纯 K 应用，并将源码与 package/ 清单放入 `apps/<category>/<app-id>/`。",
                  "Run `kense app init` to scaffold a Pure-K app and place it under `apps/<category>/<app-id>/`.",
                ),
              },
              {
                title: t("通过验证与签名门禁", "Pass Verification & Signing"),
                detail: t(
                  "通过 `k verify --solver builtin`、真实 Ed25519 发布者签名以及全部 `tests/conformance.json` 测试。",
                  "Pass `k verify --solver builtin`, real Ed25519 publisher signing, and all `tests/conformance.json` vectors.",
                ),
              },
              {
                title: t("合并后自动编目上架", "Auto-Indexed on Merge"),
                detail: t(
                  "`node scripts/build-catalog.mjs` 自动校验并同步生成网站目录与 `catalog.json` 索引。",
                  "`node scripts/build-catalog.mjs` automatically validates and indexes the app into the storefront and `catalog.json`.",
                ),
              },
            ]}
            actions={
              <>
                <Link to="/submit" className="no-underline">
                  <Button size="sm" variant="primary">{t("查看提交指南", "Submit an App")}</Button>
                </Link>
                <Link to="/protocol" className="no-underline">
                  <Button size="sm" variant="secondary">{t("阅读 KAP v1 协议", "Read KAP v1 Spec")}</Button>
                </Link>
              </>
            }
          />
        ) : (
          <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 xl:grid-cols-3">
            {displayApps.map((app) => (
              <AppCard key={app.id} app={app} onInspect={(a) => setSelectedApp(a)} />
            ))}
          </div>
        )}
      </section>

      <section>
        <div className="kstore-section-head">
          <h2>{t("Kense OS 子系统准入工作流", "Kense OS Subsystem Admission Workflow")}</h2>
          <Link to="/protocol" className="inline-flex items-center gap-1 text-xs font-medium text-fg-brand no-underline hover:underline">
            <span>{t("完整协议文档", "Full protocol docs")}</span>
            <ChevronRightIcon size={13} />
          </Link>
        </div>
        <div className="kstore-tray">
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
            <div className="flex flex-col gap-2 rounded-xl border border-border-subtle bg-surface-floating p-4">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-fg-default">
                  {t("1. 开发与形式化验证", "1. Build & Formally Verify")}
                </span>
                <Badge color="gray" className="font-mono">Pure-K</Badge>
              </div>
              <p className="m-0 text-xs text-fg-muted">
                {t(
                  "在对应分类目录下开发纯 K 应用，通过 `k verify` 证明关键领域契约并运行全量一致性测试。",
                  "Build Pure-K apps under their category directory, prove domain contracts with `k verify`, and run conformance checks.",
                )}
              </p>
              <CodeSnippet code={"make verify-apps\nmake check-catalog"} />
            </div>

            <div className="flex flex-col gap-2 rounded-xl border border-border-subtle bg-surface-floating p-4">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-fg-default">
                  {t("2. 打包与桌面显式审批", "2. Package & Desktop Approval")}
                </span>
                <Badge color="blue" className="font-mono">KAP-07</Badge>
              </div>
              <p className="m-0 text-xs text-fg-muted">
                {t(
                  "使用 Kense CLI 构建签名 `.kapp`，在「系统设置 → 应用审批」核对发布者、摘要与动作后显式安装。",
                  "Build a signed `.kapp` with Kense CLI and approve its publisher, SHA-256 digest, and actions in System Settings.",
                )}
              </p>
              <CodeSnippet code={"kense approval request build/<app-id>.kapp --json\nkense app install build/<app-id>.kapp --json"} />
            </div>

            <div className="flex flex-col gap-2 rounded-xl border border-border-subtle bg-surface-floating p-4">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-fg-default">
                  {t("3. 人类与 Agent 语义调用", "3. Semantic Invoke via KNix")}
                </span>
                <Badge color="emerald" className="font-mono">KRun+KNix</Badge>
              </div>
              <p className="m-0 text-xs text-fg-muted">
                {t(
                  "通过 `kense app describe` 与 `kense app invoke` 在离线隔离 KNix 进程中直接语义调用。",
                  "Discover actions via `kense app describe` and execute directly in isolated KNix processes via `kense app invoke`.",
                )}
              </p>
              <CodeSnippet code={"kense app describe <app-id> --json\nkense app invoke <app-id> <action> --input '{}' --json"} />
            </div>
          </div>
        </div>
      </section>

      <AppDetailDrawer app={selectedApp} onClose={() => setSelectedApp(null)} />
    </div>
  );
}
