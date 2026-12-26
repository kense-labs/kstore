import { Link } from "react-router-dom";
import { buildInstallCommands, getCategoryById, type StoreApp } from "../data/catalog";
import { useI18n } from "../i18n";
import { CategoryIcon, PlayIcon } from "./Icons";
import { Badge, Button, CodeSnippet } from "./Primitives";

export function AppCard({
  app,
  onInspect,
  onTry,
}: {
  app: StoreApp;
  onInspect: (app: StoreApp) => void;
  onTry: (app: StoreApp) => void;
}) {
  const { t, pick } = useI18n();
  const category = getCategoryById(app.category);
  const cmds = buildInstallCommands(app);

  return (
    <article className="flex flex-col justify-between gap-3 rounded-xl border border-border-subtle bg-surface-floating p-4 shadow-raised transition-colors hover:border-border">
      <div className="flex flex-col gap-2.5">
        <div className="flex items-start justify-between gap-2">
          <button
            type="button"
            onClick={() => onInspect(app)}
            className="flex min-w-0 flex-1 cursor-pointer items-start gap-2.5 border-0 bg-transparent p-0 text-left"
          >
            <span className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border-subtle bg-surface-base text-fg-default">
              <CategoryIcon name={app.icon} size={18} strokeWidth={1.5} />
            </span>
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm font-semibold text-fg-default hover:underline">
                {pick(app.name)}
              </div>
              <div className="truncate font-mono text-[11px] text-fg-subtle">
                {app.id} · v{app.version}
              </div>
            </div>
          </button>
          <Badge variant="dot" status="success">
            KAP v1
          </Badge>
        </div>

        <p className="m-0 line-clamp-2 min-h-[36px] text-xs leading-[18px] text-fg-muted">
          {pick(app.tagline)}
        </p>

        <div className="flex flex-wrap items-center gap-1.5">
          {category && (
            <Badge color={category.badgeColor}>
              {pick(category.name)}
            </Badge>
          )}
          <Badge color="gray" className="font-mono">
            {app.actions.length} {t("动作", app.actions.length > 1 ? "actions" : "action")}
          </Badge>
          <Badge color="gray" className="font-mono">
            {app.runtime.contracts.total} {t("契约", "contracts")}
          </Badge>
          <Badge color="gray" className="font-mono">
            {app.runtime.network}
          </Badge>
        </div>

        <CodeSnippet code={cmds.invoke} compact />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-1.5 border-t border-border-subtle pt-2.5">
        <div className="flex items-center gap-1.5">
          <Button size="xs" variant="secondary" onClick={() => onInspect(app)}>
            {t("查看详情", "Inspect")}
          </Button>
          <Link
            to={`/apps/${app.id}`}
            className="inline-flex h-6 items-center rounded-[6px] px-2 text-xs font-medium text-fg-muted no-underline transition-colors hover:bg-hover hover:text-fg-default"
          >
            {t("独立页", "Page")}
          </Link>
        </div>
        <Button size="xs" variant="primary" onClick={() => onTry(app)}>
          <PlayIcon size={11} strokeWidth={1.8} />
          <span>{t("KAP 试跑", "Try KAP")}</span>
        </Button>
      </div>
    </article>
  );
}
