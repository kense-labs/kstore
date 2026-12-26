import { useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { AppCard } from "../components/AppCard";
import { AppDetailDrawer } from "../components/AppDetailDrawer";
import type { DetailTabKey } from "../components/AppDetailPanel";
import { AppTable } from "../components/AppTable";
import { GridIcon, ListIcon, SearchIcon } from "../components/Icons";
import { Badge, Button, PageHeader } from "../components/Primitives";
import { catalog, filterApps, getCategoryById, type StoreApp } from "../data/catalog";
import { useI18n } from "../i18n";

export function CategoryBrowsePage({ featuredOnly = false }: { featuredOnly?: boolean }) {
  const { categoryId } = useParams<{ categoryId?: string }>();
  const navigate = useNavigate();
  const { t, pick } = useI18n();
  const [query, setQuery] = useState("");
  const [viewMode, setViewMode] = useState<"cards" | "table">("cards");
  const [drawer, setDrawer] = useState<{ app: StoreApp; tab: DetailTabKey } | null>(null);

  const activeCategory = categoryId ? getCategoryById(categoryId) : undefined;
  const apps = useMemo(
    () =>
      filterApps({
        category: activeCategory ? activeCategory.id : "all",
        query,
        featuredOnly,
      }),
    [activeCategory, query, featuredOnly],
  );

  const title = activeCategory
    ? pick(activeCategory.name)
    : featuredOnly
      ? t("官方精选应用", "Featured Applications")
      : t("全部 AI Native 应用", "All AI-Native Applications");

  const description = activeCategory
    ? pick(activeCategory.description)
    : featuredOnly
      ? t(
          "覆盖 8 大核心分类的官方代表应用，均内置原生形式化验证契约与完整 KAP v1 一致性测试。",
          "Representative apps across all 8 categories, each shipping Pure-K formal proofs and KAP v1 conformance vectors.",
        )
      : t(
          "按分类、关键词或 KAP 动作 ID 检索所有 Kense OS 子系统应用，支持卡片与表格视图切换。",
          "Filter Kense OS Subsystem applications by category, keyword, or KAP action ID in card or table view.",
        );

  const breadcrumbs = activeCategory
    ? [
        <Link key="home" to="/">{t("商店概览", "Overview")}</Link>,
        <Link key="all" to="/apps">{t("应用分类", "Categories")}</Link>,
        <span key="cur">{pick(activeCategory.name)}</span>,
      ]
    : undefined;

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title={
          <span className="inline-flex items-center gap-2">
            <span>{title}</span>
            <Badge color={activeCategory?.badgeColor ?? "gray"} className="font-mono">
              {apps.length}
            </Badge>
          </span>
        }
        description={description}
        breadcrumbs={breadcrumbs}
        extra={
          <Link to="/submit" className="no-underline">
            <Button size="sm" variant="primary">
              {t("提交新应用", "Submit App")}
            </Button>
          </Link>
        }
        toolbar={
          <div className="flex w-full flex-wrap items-center gap-2">
            <div className="relative flex items-center">
              <SearchIcon size={14} className="pointer-events-none absolute left-2.5 text-fg-subtle" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                aria-label={t("搜索应用", "Search applications")}
                placeholder={t("搜索名称、标签、KAP 动作...", "Filter by name, tag, KAP action...")}
                className="h-7 w-60 rounded-md border border-border bg-surface-floating pl-8 pr-2.5 text-xs text-fg-default outline-none placeholder:text-fg-subtle focus:border-brand"
              />
            </div>

            {!featuredOnly && (
              <div className="flex flex-wrap items-center gap-1">
                <Button
                  size="xs"
                  variant={!activeCategory ? "primary" : "tertiary"}
                  onClick={() => navigate("/apps")}
                >
                  {t("全部", "All")} ({catalog.stats.totalApps})
                </Button>
                {catalog.categories.map((cat) => (
                  <Button
                    key={cat.id}
                    size="xs"
                    variant={activeCategory?.id === cat.id ? "primary" : "tertiary"}
                    onClick={() => navigate(`/categories/${cat.id}`)}
                  >
                    {pick(cat.name)} ({cat.appCount})
                  </Button>
                ))}
              </div>
            )}

            <div className="ml-auto flex items-center gap-0.5 rounded-md border border-border-subtle bg-surface-base p-0.5">
              <Button
                size="xs"
                variant={viewMode === "cards" ? "primary" : "ghost"}
                onClick={() => setViewMode("cards")}
              >
                <GridIcon size={12} />
                <span>{t("卡片", "Cards")}</span>
              </Button>
              <Button
                size="xs"
                variant={viewMode === "table" ? "primary" : "ghost"}
                onClick={() => setViewMode("table")}
              >
                <ListIcon size={12} />
                <span>{t("表格", "Table")}</span>
              </Button>
            </div>
          </div>
        }
      />

      {apps.length === 0 ? (
        <div className="flex min-h-[200px] flex-col items-center justify-center gap-2 rounded-xl border border-border-subtle bg-surface-base p-8 text-center">
          <div className="text-sm font-semibold text-fg-default">
            {t("未找到符合条件的应用", "No matching applications")}
          </div>
          <div className="text-xs text-fg-subtle">
            {t("尝试清空搜索关键词或切换到全部分类查看。", "Clear the search query or switch back to all categories.")}
          </div>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => {
              setQuery("");
              if (activeCategory) navigate("/apps");
            }}
          >
            {t("重置筛选", "Reset filters")}
          </Button>
        </div>
      ) : viewMode === "cards" ? (
        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 xl:grid-cols-3">
          {apps.map((app) => (
            <AppCard
              key={app.id}
              app={app}
              onInspect={(a) => setDrawer({ app: a, tab: "overview" })}
              onTry={(a) => setDrawer({ app: a, tab: "actions" })}
            />
          ))}
        </div>
      ) : (
        <AppTable
          apps={apps}
          onInspect={(a) => setDrawer({ app: a, tab: "overview" })}
          onTry={(a) => setDrawer({ app: a, tab: "actions" })}
        />
      )}

      <AppDetailDrawer
        app={drawer?.app ?? null}
        initialTab={drawer?.tab ?? "overview"}
        onClose={() => setDrawer(null)}
      />
    </div>
  );
}
