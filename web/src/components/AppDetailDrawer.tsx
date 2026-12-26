import { useEffect } from "react";
import { Link } from "react-router-dom";
import type { StoreApp } from "../data/catalog";
import { useI18n } from "../i18n";
import { AppDetailPanel, type DetailTabKey } from "./AppDetailPanel";
import { AppIcon, CloseIcon, ExternalIcon } from "./Icons";
import { Button } from "./Primitives";

export function AppDetailDrawer({
  app,
  initialTab = "overview",
  onClose,
}: {
  app: StoreApp | null;
  initialTab?: DetailTabKey;
  onClose: () => void;
}) {
  const { t, pick } = useI18n();

  useEffect(() => {
    if (!app) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [app, onClose]);

  if (!app) return null;

  return (
    <div className="kstore-drawer-backdrop" onClick={onClose}>
      <section
        role="dialog"
        aria-modal="true"
        aria-label={pick(app.name)}
        className="kstore-drawer-panel"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-border px-5 py-4">
          <div className="flex min-w-0 items-center gap-3">
            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-border-subtle bg-surface-base text-fg-default">
              <AppIcon icon={app.icon} iconSvg={app.iconSvg} size={app.iconSvg ? 30 : 19} />
            </span>
            <div className="min-w-0">
              <h2 className="m-0 truncate text-base font-semibold text-fg-default">
                {pick(app.name)}
              </h2>
              <div className="truncate font-mono text-xs text-fg-subtle">
                {app.id} · v{app.version} · {app.path}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <Link
              to={`/apps/${app.id}`}
              onClick={onClose}
              className="inline-flex h-7 items-center gap-1 rounded-md border border-border bg-surface-floating px-2.5 text-xs font-medium text-fg-default no-underline hover:bg-hover"
            >
              <span>{t("全屏打开", "Full page")}</span>
              <ExternalIcon size={12} />
            </Link>
            <Button size="sm" variant="ghost" iconOnly aria-label={t("关闭", "Close")} onClick={onClose}>
              <CloseIcon size={16} />
            </Button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4">
          <AppDetailPanel key={`${app.id}:${initialTab}`} app={app} initialTab={initialTab} />
        </div>
      </section>
    </div>
  );
}
