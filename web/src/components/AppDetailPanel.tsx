import { useState } from "react";
import { buildInstallCommands, getCategoryById, REPO_URL, type StoreApp } from "../data/catalog";
import { useI18n } from "../i18n";
import { ExternalIcon } from "./Icons";
import { KapPlayground } from "./KapPlayground";
import { Badge, CodeSnippet } from "./Primitives";

export type DetailTabKey = "overview" | "actions" | "conformance" | "docs";

export function AppDetailPanel({
  app,
  initialTab = "overview",
}: {
  app: StoreApp;
  initialTab?: DetailTabKey;
}) {
  const { t, pick } = useI18n();
  const [tab, setTab] = useState<DetailTabKey>(initialTab);
  const category = getCategoryById(app.category);
  const cmds = buildInstallCommands(app);
  const sourceUrl = `${REPO_URL}/tree/main/${app.path}`;

  const tabs: { key: DetailTabKey; label: string; count?: number }[] = [
    { key: "overview", label: t("概览与安装", "Overview") },
    { key: "actions", label: t("KAP 能力与试跑", "Actions & Playground"), count: app.actions.length },
    { key: "conformance", label: t("一致性测试", "Conformance"), count: app.conformance.length },
    { key: "docs", label: t("用户与 Agent 指南", "User & Agent Docs") },
  ];

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-1 border-b border-border">
        {tabs.map((item) => {
          const active = tab === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => setTab(item.key)}
              className={`-mb-px inline-flex cursor-pointer items-center gap-1.5 border-b-2 px-3 py-2 text-xs font-medium transition-colors ${
                active
                  ? "border-brand text-fg-default"
                  : "border-transparent text-fg-subtle hover:text-fg-default"
              }`}
            >
              <span>{item.label}</span>
              {item.count !== undefined && (
                <span className="rounded bg-surface-muted px-1.5 py-0.2 font-mono text-[11px] tabular-nums text-fg-subtle">
                  {item.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {tab === "overview" && (
        <div className="flex flex-col gap-4">
          <p className="m-0 text-sm leading-6 text-fg-muted">{pick(app.description)}</p>

          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            <div className="rounded-lg border border-border-subtle bg-surface-base p-3">
              <div className="text-[11px] text-fg-subtle">{t("分类", "Category")}</div>
              <div className="mt-1">
                {category && <Badge color={category.badgeColor}>{pick(category.name)}</Badge>}
              </div>
            </div>
            <div className="rounded-lg border border-border-subtle bg-surface-base p-3">
              <div className="text-[11px] text-fg-subtle">{t("协议版本", "Protocol")}</div>
              <div className="mt-1 font-mono text-xs font-medium text-fg-default">{app.runtime.protocol}</div>
            </div>
            <div className="rounded-lg border border-border-subtle bg-surface-base p-3">
              <div className="text-[11px] text-fg-subtle">{t("运行时边界", "Runtime")}</div>
              <div className="mt-1 font-mono text-xs font-medium text-fg-default">
                {app.runtime.surface} / {app.runtime.network}
              </div>
            </div>
            <div className="rounded-lg border border-border-subtle bg-surface-base p-3">
              <div className="text-[11px] text-fg-subtle">{t("形式化契约", "Formal Proofs")}</div>
              <div className="mt-1 font-mono text-xs font-medium text-fg-success">
                {app.runtime.contracts.total} ({app.runtime.language})
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <h3 className="m-0 text-sm font-semibold text-fg-default">
                {t("Kense OS 子系统构建、审批与安装", "Build, Approve & Install in Kense OS Subsystem")}
              </h3>
              <a
                href={sourceUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-xs font-medium text-fg-brand hover:underline"
              >
                <span className="font-mono">{app.path}</span>
                <ExternalIcon size={12} />
              </a>
            </div>
            <CodeSnippet
              label={t("1. 拉取 Monorepo 与原生验证", "1. Clone & Formal Verification")}
              code={`${cmds.clone}\n${cmds.verify}`}
            />
            <CodeSnippet
              label={t("2. 桌面审批与显式安装 (KAP-07)", "2. Desktop Approval & Explicit Install (KAP-07)")}
              code={`${cmds.approval}\n${cmds.install}\n${cmds.invoke}`}
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs text-fg-subtle">{t("关联子系统：", "Subsystem:")}</span>
            <Badge color="gray">{app.subsystem}</Badge>
            {app.tags.map((tag) => (
              <Badge key={tag} color="gray" className="font-mono">
                #{tag}
              </Badge>
            ))}
          </div>
        </div>
      )}

      {tab === "actions" && (
        <div className="flex flex-col gap-4">
          <KapPlayground app={app} />

          <div className="flex flex-col gap-3">
            <h3 className="m-0 text-sm font-semibold text-fg-default">
              {t("已声明能力与 JSON Schema", "Declared Capabilities & JSON Schemas")}
            </h3>
            {app.actions.map((action) => (
              <div
                key={action.id}
                className="flex flex-col gap-2.5 rounded-xl border border-border-subtle bg-surface-floating p-3.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="font-mono text-sm font-semibold text-fg-default">{action.id}</div>
                    <div className="text-xs text-fg-muted">{action.title}</div>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    <Badge color="gray" className="font-mono">{action.kind}</Badge>
                    <Badge color="gray" className="font-mono">{action.execution}</Badge>
                    <Badge color="emerald" className="font-mono">{action.idempotency}</Badge>
                  </div>
                </div>
                <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
                  <CodeSnippet
                    label={`Input · ${action.input}`}
                    code={JSON.stringify(app.schemas[action.input] ?? {}, null, 2)}
                  />
                  <CodeSnippet
                    label={`Output · ${action.output}`}
                    code={JSON.stringify(app.schemas[action.output] ?? {}, null, 2)}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "conformance" && (
        <div className="flex flex-col gap-4">
          <div className="kstore-table-wrap">
            <table className="kstore-table">
              <thead>
                <tr>
                  <th>{t("用例 ID", "Case ID")}</th>
                  <th>{t("动作", "Action")}</th>
                  <th>{t("输入", "Input")}</th>
                  <th>{t("期望输出", "Expected Output")}</th>
                </tr>
              </thead>
              <tbody>
                {app.conformance.map((tc) => (
                  <tr key={tc.id}>
                    <td className="font-mono text-xs font-medium text-fg-default">{tc.id}</td>
                    <td>
                      <Badge color="gray" className="font-mono">{tc.action}</Badge>
                    </td>
                    <td className="font-mono text-xs text-fg-muted">{JSON.stringify(tc.input)}</td>
                    <td className="font-mono text-xs text-fg-success">{JSON.stringify(tc.output)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="rounded-xl border border-border-subtle bg-surface-base p-3.5">
            <div className="text-xs font-semibold text-fg-default">
              {t("功能映射 (features.json)", "Feature Traceability (features.json)")}
            </div>
            <div className="mt-2 flex flex-col gap-2">
              {app.features.map((f) => (
                <div key={f.id} className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div>
                    <span className="font-medium text-fg-default">{f.name}</span>
                    <span className="ml-2 text-fg-subtle">{f.gui}</span>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {f.actions.map((a) => (
                      <Badge key={a} color="blue" className="font-mono">{a}</Badge>
                    ))}
                    {f.tests.map((tid) => (
                      <Badge key={tid} status="success" className="font-mono">{tid}</Badge>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === "docs" && (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <div className="rounded-xl border border-border-subtle bg-surface-base p-4">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-semibold text-fg-default">docs/user.md</span>
              <Badge color="gray">{t("人类使用指南", "Human Guide")}</Badge>
            </div>
            <pre className="m-0 whitespace-pre-wrap font-sans text-sm leading-6 text-fg-muted">
              {app.docs.user}
            </pre>
          </div>
          <div className="rounded-xl border border-border-subtle bg-surface-base p-4">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-semibold text-fg-default">docs/agent.md</span>
              <Badge color="amber">{t("AI Agent 指南", "Agent Guide")}</Badge>
            </div>
            <pre className="m-0 whitespace-pre-wrap font-sans text-sm leading-6 text-fg-muted">
              {app.docs.agent}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
}
