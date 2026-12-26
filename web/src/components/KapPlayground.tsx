import { useEffect, useState } from "react";
import type { StoreApp } from "../data/catalog";
import { simulateKapInvoke, type KapSimulationResult } from "../data/kapSimulator";
import { useI18n } from "../i18n";
import { PlayIcon } from "./Icons";
import { Badge, Button, CodeSnippet } from "./Primitives";

export function KapPlayground({ app }: { app: StoreApp }) {
  const { t } = useI18n();
  const [actionId, setActionId] = useState(app.actions[0]?.id ?? "");
  const selectedAction = app.actions.find((a) => a.id === actionId) ?? app.actions[0];
  const [inputText, setInputText] = useState(() =>
    JSON.stringify(selectedAction?.examples[0]?.input ?? {}, null, 2),
  );
  const [parseError, setParseError] = useState("");
  const [output, setOutput] = useState<KapSimulationResult | null>(() =>
    selectedAction ? simulateKapInvoke(selectedAction.id, selectedAction.examples[0]?.input ?? {}) : null,
  );

  useEffect(() => {
    const first = app.actions[0];
    if (!first) return;
    setActionId(first.id);
    const sample = first.examples[0]?.input ?? {};
    setInputText(JSON.stringify(sample, null, 2));
    setParseError("");
    setOutput(simulateKapInvoke(first.id, sample));
  }, [app]);

  const selectAction = (nextId: string) => {
    setActionId(nextId);
    const act = app.actions.find((a) => a.id === nextId);
    const sample = act?.examples[0]?.input ?? {};
    setInputText(JSON.stringify(sample, null, 2));
    setParseError("");
    if (act) setOutput(simulateKapInvoke(act.id, sample));
  };

  const runInvoke = () => {
    if (!selectedAction) return;
    try {
      const parsed = JSON.parse(inputText) as Record<string, unknown>;
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
        setParseError(t("输入必须是 JSON 对象", "Input must be a JSON object"));
        return;
      }
      setParseError("");
      setOutput(simulateKapInvoke(selectedAction.id, parsed));
    } catch (e) {
      setParseError((e as Error).message);
    }
  };

  if (!selectedAction) return null;

  let cliPayload = "{}";
  try {
    cliPayload = JSON.stringify(JSON.parse(inputText));
  } catch {
    cliPayload = JSON.stringify(selectedAction.examples[0]?.input ?? {});
  }
  const cliCommand = `kense app invoke ${app.id} ${selectedAction.id} --input '${cliPayload}' --json`;

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-border bg-surface-base p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {app.actions.map((a) => (
            <Button
              key={a.id}
              size="xs"
              variant={a.id === selectedAction.id ? "primary" : "tertiary"}
              onClick={() => selectAction(a.id)}
              className="font-mono"
            >
              {a.id}
            </Button>
          ))}
        </div>
        <Badge variant="dot" status="success">
          kense-os.kap.v1 · sync/offline
        </Badge>
      </div>

      <p className="m-0 text-xs text-fg-muted">{selectedAction.description}</p>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between">
            <label htmlFor={`kap-input-${app.id}`} className="text-xs font-medium text-fg-default">
              {t("输入载荷 (JSON)", "Input Payload (JSON)")}
            </label>
            <Button size="xs" variant="primary" onClick={runInvoke}>
              <PlayIcon size={11} />
              <span>{t("执行 KAP 调用", "Run kap.invoke")}</span>
            </Button>
          </div>
          <textarea
            id={`kap-input-${app.id}`}
            rows={6}
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            spellCheck={false}
            className="w-full rounded-lg border border-border bg-surface-floating p-2.5 font-mono text-xs text-fg-default outline-none focus:border-brand"
          />
          {parseError && (
            <div className="text-xs text-fg-danger">{parseError}</div>
          )}
        </div>

        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-fg-default">
              {t("KAP v1 响应帧", "KAP v1 Response Frame")}
            </span>
            {output && (
              <Badge variant="dot" status={output.ok ? "success" : "danger"}>
                {output.ok ? "ok: true" : "INVALID_INPUT"}
              </Badge>
            )}
          </div>
          <pre className="kstore-code min-h-[132px] bg-surface-floating">
            {output ? JSON.stringify(output.responseFrame, null, 2) : "—"}
          </pre>
        </div>
      </div>

      <CodeSnippet label={t("等效 Kense OS CLI 命令", "Equivalent Kense OS CLI")} code={cliCommand} />
    </div>
  );
}
