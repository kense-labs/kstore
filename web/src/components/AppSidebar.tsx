import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { catalog } from "../data/catalog";
import { useI18n } from "../i18n";
import type { ActivityWorkspace } from "./ActivityBar";
import {
  BookIcon,
  CategoryIcon,
  ChevronDownIcon,
  ChevronRightIcon,
  CloseIcon,
  GridIcon,
  HomeIcon,
  StarIcon,
  UploadIcon,
} from "./Icons";

interface SidebarProps {
  workspace: ActivityWorkspace;
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
}

export function AppSidebar({ workspace, mobileOpen = false, onCloseMobile }: SidebarProps) {
  const { pathname } = useLocation();
  const { t, pick } = useI18n();
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});

  const toggleGroup = (id: string) => setCollapsed((prev) => ({ ...prev, [id]: !prev[id] }));

  const showDiscover = workspace === "discover";
  const showCategories = workspace === "discover" || workspace === "categories";
  const showProtocol = workspace === "discover" || workspace === "protocol";

  const isCurrent = (target: string) => {
    if (target === "/") return pathname === "/";
    return pathname === target || pathname.startsWith(`${target}/`);
  };

  const navBody = (
    <>
      {showDiscover && (
        <div className="app-sidebar-group">
          <Link to="/" onClick={onCloseMobile} className="app-sidebar-item" aria-current={isCurrent("/") ? "page" : undefined}>
            <HomeIcon size={16} strokeWidth={1.5} />
            <span className="truncate">{t("商店概览", "Overview")}</span>
          </Link>
          <Link to="/apps" onClick={onCloseMobile} className="app-sidebar-item" aria-current={pathname === "/apps" ? "page" : undefined}>
            <GridIcon size={16} strokeWidth={1.5} />
            <span className="truncate">{t("全部应用", "All Apps")}</span>
            <span className="app-sidebar-count">{catalog.stats.totalApps}</span>
          </Link>
          <Link to="/featured" onClick={onCloseMobile} className="app-sidebar-item" aria-current={isCurrent("/featured") ? "page" : undefined}>
            <StarIcon size={16} strokeWidth={1.5} />
            <span className="truncate">{t("官方精选", "Featured")}</span>
            <span className="app-sidebar-count">{catalog.apps.filter((a) => a.featured).length}</span>
          </Link>
        </div>
      )}

      {showCategories && (
        <div className="app-sidebar-group">
          <button
            type="button"
            className="app-sidebar-group-btn"
            aria-expanded={!collapsed.categories}
            onClick={() => toggleGroup("categories")}
          >
            <span>{t("应用分类", "Categories")}</span>
            <span className="inline-flex items-center gap-1">
              {collapsed.categories && <span className="tabular-nums">{catalog.categories.length}</span>}
              {collapsed.categories ? <ChevronRightIcon size={12} /> : <ChevronDownIcon size={12} />}
            </span>
          </button>
          {!collapsed.categories && (
            <nav aria-label={t("应用分类", "Categories")}>
              {catalog.categories.map((cat) => {
                const to = `/categories/${cat.id}`;
                return (
                  <Link
                    key={cat.id}
                    to={to}
                    onClick={onCloseMobile}
                    className="app-sidebar-item"
                    aria-current={isCurrent(to) ? "page" : undefined}
                  >
                    <CategoryIcon name={cat.icon} size={16} strokeWidth={1.5} />
                    <span className="truncate">{pick(cat.name)}</span>
                    <span className="app-sidebar-count">{cat.appCount}</span>
                  </Link>
                );
              })}
            </nav>
          )}
        </div>
      )}

      {showProtocol && (
        <div className="app-sidebar-group">
          <button
            type="button"
            className="app-sidebar-group-btn"
            aria-expanded={!collapsed.ecosystem}
            onClick={() => toggleGroup("ecosystem")}
          >
            <span>{t("协议与生态", "Protocol")}</span>
            {collapsed.ecosystem ? <ChevronRightIcon size={12} /> : <ChevronDownIcon size={12} />}
          </button>
          {!collapsed.ecosystem && (
            <nav aria-label={t("协议与生态", "Protocol")}>
              <Link
                to="/protocol"
                onClick={onCloseMobile}
                className="app-sidebar-item"
                aria-current={isCurrent("/protocol") ? "page" : undefined}
              >
                <BookIcon size={16} strokeWidth={1.5} />
                <span className="truncate">{t("KAP 协议", "KAP v1 Spec")}</span>
              </Link>
              <Link
                to="/submit"
                onClick={onCloseMobile}
                className="app-sidebar-item"
                aria-current={isCurrent("/submit") ? "page" : undefined}
              >
                <UploadIcon size={16} strokeWidth={1.5} />
                <span className="truncate">{t("提交应用", "Submit App")}</span>
              </Link>
            </nav>
          )}
        </div>
      )}
    </>
  );

  return (
    <>
      <aside className="app-sidebar is-desktop" aria-label={t("侧边导航", "Sidebar navigation")}>
        {navBody}
      </aside>
      {mobileOpen && (
        <div className="fixed inset-0 z-[90] flex bg-black/40 lg:hidden" onClick={onCloseMobile}>
          <aside
            className="h-full w-64 overflow-y-auto border-r border-border bg-surface-base p-3 shadow-overlay"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-2 flex items-center justify-between px-2">
              <span className="text-sm font-semibold text-fg-default">KStore</span>
              <button
                type="button"
                aria-label="Close menu"
                onClick={onCloseMobile}
                className="rounded-md p-1 text-fg-subtle hover:bg-hover hover:text-fg-default"
              >
                <CloseIcon size={16} />
              </button>
            </div>
            {navBody}
          </aside>
        </div>
      )}
    </>
  );
}
