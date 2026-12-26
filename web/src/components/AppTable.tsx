import { Link } from "react-router-dom";
import { getCategoryById, type StoreApp } from "../data/catalog";
import { useI18n } from "../i18n";
import { AppIcon } from "./Icons";
import { Badge, Button } from "./Primitives";

export function AppTable({
  apps,
  onInspect,
}: {
  apps: StoreApp[];
  onInspect: (app: StoreApp) => void;
}) {
  const { t, pick } = useI18n();

  return (
    <div className="kstore-table-wrap">
      <table className="kstore-table">
        <thead>
          <tr>
            <th>{t("应用", "Application")}</th>
            <th>{t("分类", "Category")}</th>
            <th>{t("子系统", "Subsystem")}</th>
            <th>{t("KAP 动作", "KAP Actions")}</th>
            <th>{t("形式化契约", "Contracts")}</th>
            <th>{t("状态", "Status")}</th>
            <th className="text-right">{t("操作", "Actions")}</th>
          </tr>
        </thead>
        <tbody>
          {apps.map((app) => {
            const cat = getCategoryById(app.category);
            return (
              <tr key={app.id}>
                <td>
                  <button
                    type="button"
                    onClick={() => onInspect(app)}
                    className="flex cursor-pointer items-center gap-2.5 border-0 bg-transparent p-0 text-left"
                  >
                    <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-border-subtle bg-surface-base text-fg-default">
                      <AppIcon icon={app.icon} iconSvg={app.iconSvg} size={app.iconSvg ? 24 : 15} />
                    </span>
                    <div className="min-w-0">
                      <div className="font-medium text-fg-default hover:underline">{pick(app.name)}</div>
                      <div className="font-mono text-xs text-fg-subtle">{app.id} · v{app.version}</div>
                    </div>
                  </button>
                </td>
                <td>{cat && <Badge color={cat.badgeColor}>{pick(cat.name)}</Badge>}</td>
                <td className="text-xs text-fg-muted">{app.subsystem}</td>
                <td>
                  <div className="flex flex-wrap gap-1">
                    {app.actions.map((a) => (
                      <Badge key={a.id} color="gray" className="font-mono">
                        {a.id}
                      </Badge>
                    ))}
                  </div>
                </td>
                <td className="font-mono text-xs tabular-nums text-fg-muted">
                  {app.runtime.contracts.total} ({app.runtime.loc} LOC)
                </td>
                <td>
                  <Badge variant="dot" status="success">
                    {t("已验证", "Verified")}
                  </Badge>
                </td>
                <td>
                  <div className="flex justify-end gap-1.5">
                    <Link to={`/apps/${app.id}`} className="no-underline">
                      <Button size="xs" variant="secondary">{t("详情页", "Page")}</Button>
                    </Link>
                    <Button size="xs" variant="primary" onClick={() => onInspect(app)}>
                      {t("检视", "Inspect")}
                    </Button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
