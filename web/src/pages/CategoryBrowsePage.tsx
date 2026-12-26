import { useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { AppCard } from "../components/AppCard";
import { AppDetailDrawer } from "../components/AppDetailDrawer";
import { AppTable } from "../components/AppTable";
import { CategoryIcon, GridIcon, ListIcon, SearchIcon } from "../components/Icons";
import { Badge, Button, PageHeader } from "../components/Primitives";
import { QuickStartEmpty } from "../components/QuickStartEmpty";
import { catalog, filterApps, getCategoryById, type StoreApp } from "../data/catalog";
import { useI18n } from "../i18n";

export function CategoryBrowsePage({ featuredOnly = false }: { featuredOnly?: boolean }) {
  const { categoryId } = useParams<{ categoryId?: string }>();
  const navigate = useNavigate();
  const { t, pick } = useI18n();
  const [query, setQuery] = useState("");
  const [viewMode, setViewMode] = useState<"cards" | "table">("cards");
  const [selectedApp, setSelectedApp] = useState<StoreApp | null>(null);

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
      ? t("官方精选", "Featured Applications")
      : t("全部应用", "All Applications");

  const description = activeCategory
    ? pick(activeCategory.description)
    : featuredOnly
      ? t(
          "已通过完整 KAP v1 准入验证并标记为精选的 Kense OS 子系统 AI Native 应用。",
          "Featured Kense OS Subsystem AI-Native applications that have passed full KAP v1 admission.",
        )
      : t(
          "按分类、关键词或 KAP 动作 ID 检索 Monorepo 中已收录的 Kense OS 子系统应用。",
          "Browse and filter published Kense OS Subsystem applications across all categories.",
        );

  const breadcrumbs = activeCategory
    ? [
        <Link key="home" to="/">{t("商店概览", "Overview")}</Link>,
        <Link key="all" to="/apps">{t("应用分类", "Categories")}</Link>,
        <span key="cur">{pick(activeCategory.name)}</span>,
      ]
    : undefined;

  const submitHref = activeCategory ? `/submit?category=${activeCategory.id}` : "/submit";
  const hasSearch = query.trim().length > 0;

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
          <Link to={submitHref} className="no-underline">
            <Button size="sm" variant="primary">
              {t("提交应用", "Submit App")}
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
        hasSearch ? (
          <div className="flex min-h-[200px] flex-col items-center justify-center gap-2 rounded-xl border border-border-subtle bg-surface-base p-8 text-center">
            <div className="text-sm font-semibold text-fg-default">
              {t("未找到匹配的应用", "No matching applications")}
            </div>
            <div className="text-xs text-fg-subtle">
              {t("尝试清空搜索关键词或切换到其他分类。", "Clear the search query or switch categories.")}
            </div>
            <Button size="sm" variant="secondary" onClick={() => setQuery("")}>
              {t("清空搜索", "Clear search")}
            </Button>
          </div>
        ) : (
          <QuickStartEmpty
            icon={activeCategory ? <CategoryIcon name={activeCategory.icon} size={20} /> : <GridIcon size={20} />}
            title={
              activeCategory
                ? t(`「${pick(activeCategory.name)}」分类暂无已上架应用`, `No published apps in ${pick(activeCategory.name)} yet`)
                : t("暂无已上架应用", "No published applications yet")
            }
            description={
              activeCategory
                ? t(
                    `将符合 KAP v1 与原生形式化验证的纯 K 应用提交至 apps/${activeCategory.id}/<app-id>/ 即可在此分类展示。`,
                    `Submit a verified Pure-K KAP v1 application under apps/${activeCategory.id}/<app-id>/ to publish it in this category.`,
                  )
                : t(
                    "向 apps/<category>/<app-id>/ 提交通过 KAP v1 与形式化验证的真实应用后，将自动出现在目录中。",
                    "Add a verified Pure-K KAP v1 application under apps/<category>/<app-id>/ to publish it here.",
                  )
            }
            actions={
              <>
                <Link to={submitHref} className="no-underline">
                  <Button size="sm" variant="primary">
                    {activeCategory
                      ? t(`向「${pick(activeCategory.name)}」提交应用`, `Submit to ${pick(activeCategory.name)}`)
                      : t("提交首个应用", "Submit Application")}
                  </Button>
                </Link>
                <Link to="/protocol" className="no-underline">
                  <Button size="sm" variant="secondary">{t("查看 KAP v1 规范", "KAP v1 Spec")}</Button>
                </Link>
              </>
            }
          />
        )
      ) : viewMode === "cards" ? (
        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 xl:grid-cols-3">
          {apps.map((app) => (
            <AppCard key={app.id} app={app} onInspect={(a) => setSelectedApp(a)} />
          ))}
        </div>
      ) : (
        <AppTable apps={apps} onInspect={(a) => setSelectedApp(a)} />
      )}

      <AppDetailDrawer app={selectedApp} onClose={() => setSelectedApp(null)} />
    </div>
  );
}
