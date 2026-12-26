import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { catalog, getCategoryById } from "../data/catalog";
import { useI18n } from "../i18n";
import { BookIcon, CategoryIcon, GridIcon, SearchIcon, UploadIcon } from "./Icons";

interface PaletteEntry {
  key: string;
  to: string;
  title: string;
  subtitle: string;
  group: string;
  icon: string;
}

export function QuickJumpPalette({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { t, pick } = useI18n();
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const entries = useMemo<PaletteEntry[]>(() => {
    const out: PaletteEntry[] = [];
    for (const app of catalog.apps) {
      const cat = getCategoryById(app.category);
      out.push({
        key: `app:${app.id}`,
        to: `/apps/${app.id}`,
        title: `${pick(app.name)} (${app.id})`,
        subtitle: `${cat ? pick(cat.name) : app.category} · ${app.actions.map((a) => a.id).join(", ")}`,
        group: t("应用", "App"),
        icon: app.icon,
      });
    }
    for (const cat of catalog.categories) {
      out.push({
        key: `cat:${cat.id}`,
        to: `/categories/${cat.id}`,
        title: pick(cat.name),
        subtitle: `${pick(cat.short)} · ${cat.appCount}`,
        group: t("分类", "Category"),
        icon: cat.icon,
      });
    }
    out.push(
      { key: "page:all", to: "/apps", title: t("全部应用", "All Apps"), subtitle: t("浏览所有 KAP v1 应用", "Browse all KAP v1 apps"), group: t("页面", "Page"), icon: "grid" },
      { key: "page:protocol", to: "/protocol", title: t("KAP v1 协议规范", "KAP v1 Specification"), subtitle: "KAP-01 .. KAP-10 · KRun + KNix", group: t("页面", "Page"), icon: "book" },
      { key: "page:submit", to: "/submit", title: t("提交 AI Native 应用", "Submit AI-Native App"), subtitle: "apps/<category>/<id>/", group: t("页面", "Page"), icon: "upload" },
    );
    return out;
  }, [pick, t]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return entries.slice(0, 14);
    return entries.filter(
      (e) =>
        e.title.toLowerCase().includes(q) ||
        e.subtitle.toLowerCase().includes(q) ||
        e.group.toLowerCase().includes(q) ||
        e.to.toLowerCase().includes(q),
    );
  }, [entries, query]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        onOpenChange(!open);
      } else if (e.key === "Escape" && open) {
        onOpenChange(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onOpenChange]);

  useEffect(() => {
    if (open) {
      setQuery("");
      setActiveIndex(0);
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [open]);

  const safeIndex = filtered.length === 0 ? 0 : Math.min(activeIndex, filtered.length - 1);

  const jump = (entry: PaletteEntry) => {
    onOpenChange(false);
    navigate(entry.to);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => onOpenChange(true)}
        aria-label={t("快速搜索应用或分类", "Quick search apps or categories")}
        className="inline-flex h-7 cursor-pointer items-center gap-2 rounded-md border border-border-subtle bg-surface-floating px-2.5 text-xs text-fg-subtle transition-colors hover:border-border hover:text-fg-default"
      >
        <SearchIcon size={13} strokeWidth={1.6} />
        <span className="hidden sm:inline">{t("搜索应用、分类、动作...", "Search apps, categories, actions...")}</span>
        <kbd className="rounded border border-border-subtle bg-surface-muted px-1 font-mono text-[10px] leading-4 text-fg-subtle">
          ⌘K
        </kbd>
      </button>

      {open && (
        <div
          className="fixed inset-0 z-[100] flex items-start justify-center bg-black/45 px-4 pt-[12vh]"
          onClick={() => onOpenChange(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={t("快速跳转", "Quick jump")}
            className="w-full max-w-xl overflow-hidden rounded-xl border border-border bg-surface-overlay shadow-overlay"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2 border-b border-border-subtle px-3.5 py-2.5">
              <SearchIcon size={15} strokeWidth={1.6} className="shrink-0 text-fg-subtle" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setActiveIndex(0);
                }}
                onKeyDown={(e) => {
                  if (e.key === "ArrowDown") {
                    e.preventDefault();
                    setActiveIndex((p) => (filtered.length ? (p + 1) % filtered.length : 0));
                  } else if (e.key === "ArrowUp") {
                    e.preventDefault();
                    setActiveIndex((p) => (filtered.length ? (p - 1 + filtered.length) % filtered.length : 0));
                  } else if (e.key === "Enter" && filtered[safeIndex]) {
                    e.preventDefault();
                    jump(filtered[safeIndex]);
                  }
                }}
                placeholder={t("输入应用名、分类（如 金融/游戏/办公）或 KAP 动作 ID...", "Type app name, category (office/games/finance), or KAP action...")}
                className="min-w-0 flex-1 bg-transparent text-sm text-fg-default outline-none placeholder:text-fg-subtle"
              />
              <button
                type="button"
                onClick={() => onOpenChange(false)}
                className="shrink-0 cursor-pointer rounded border border-border-subtle bg-surface-muted px-1.5 py-0.5 font-mono text-[10px] text-fg-subtle hover:text-fg-default"
              >
                ESC
              </button>
            </div>
            <div className="max-h-80 overflow-y-auto p-1.5" role="listbox">
              {filtered.length === 0 ? (
                <div className="px-3 py-8 text-center text-xs text-fg-subtle">
                  {t("未找到匹配的应用或分类", "No matching apps or categories")}
                </div>
              ) : (
                filtered.map((entry, idx) => {
                  const active = idx === safeIndex;
                  return (
                    <button
                      key={entry.key}
                      type="button"
                      role="option"
                      aria-selected={active}
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() => jump(entry)}
                      className={`flex w-full cursor-pointer items-center justify-between gap-3 rounded-lg px-3 py-2 text-left transition-colors ${
                        active ? "bg-surface-raised text-fg-default" : "text-fg-muted hover:bg-hover"
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-border-subtle bg-surface-floating text-fg-default">
                          {entry.icon === "grid" ? (
                            <GridIcon size={14} />
                          ) : entry.icon === "book" ? (
                            <BookIcon size={14} />
                          ) : entry.icon === "upload" ? (
                            <UploadIcon size={14} />
                          ) : (
                            <CategoryIcon name={entry.icon} size={14} />
                          )}
                        </span>
                        <div className="min-w-0">
                          <div className="truncate text-sm font-medium text-fg-default">{entry.title}</div>
                          <div className="truncate font-mono text-[11px] text-fg-subtle">{entry.subtitle}</div>
                        </div>
                      </div>
                      <span className="shrink-0 rounded bg-surface-muted px-1.5 py-0.5 text-[11px] text-fg-subtle">
                        {entry.group}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
