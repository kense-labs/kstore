import { Link, useParams } from "react-router-dom";
import { AppDetailPanel } from "../components/AppDetailPanel";
import { AppIcon, ExternalIcon } from "../components/Icons";
import { Badge, Button, PageHeader } from "../components/Primitives";
import { getAppById, getCategoryById, REPO_URL } from "../data/catalog";
import { useI18n } from "../i18n";

export function AppDetailPage() {
  const { appId } = useParams<{ appId: string }>();
  const { t, pick } = useI18n();
  const app = appId ? getAppById(appId) : undefined;

  if (!app) {
    return (
      <div className="flex min-h-[260px] flex-col items-center justify-center gap-3 text-center">
        <h1 className="m-0 text-lg font-semibold text-fg-default">
          {t("未找到该应用", "Application not found")}
        </h1>
        <p className="m-0 text-sm text-fg-muted font-mono">{appId}</p>
        <Link to="/apps" className="no-underline">
          <Button size="sm" variant="primary">{t("返回应用列表", "Back to all apps")}</Button>
        </Link>
      </div>
    );
  }

  const category = getCategoryById(app.category);

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        breadcrumbs={[
          <Link key="home" to="/">{t("商店概览", "Overview")}</Link>,
          category ? (
            <Link key="cat" to={`/categories/${category.id}`}>{pick(category.name)}</Link>
          ) : (
            <Link key="all" to="/apps">{t("全部应用", "All Apps")}</Link>
          ),
          <span key="app">{pick(app.name)}</span>,
        ]}
        title={
          <span className="inline-flex flex-wrap items-center gap-2">
            <AppIcon icon={app.icon} iconSvg={app.iconSvg} size={app.iconSvg ? 24 : 18} />
            <span>{pick(app.name)}</span>
            <Badge color="gray" className="font-mono">v{app.version}</Badge>
            <Badge variant="dot" status="success">KAP v1</Badge>
          </span>
        }
        description={pick(app.tagline)}
        extra={
          <a
            href={`${REPO_URL}/tree/main/${app.path}`}
            target="_blank"
            rel="noreferrer"
            className="no-underline"
          >
            <Button size="sm" variant="secondary">
              <span>{t("查看纯 K 源码", "View Pure-K Source")}</span>
              <ExternalIcon size={13} />
            </Button>
          </a>
        }
      />

      <AppDetailPanel key={app.id} app={app} initialTab="overview" />
    </div>
  );
}
