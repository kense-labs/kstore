import { Link } from "react-router-dom";
import { Badge, Button, CodeSnippet, PageHeader } from "../components/Primitives";
import { useI18n } from "../i18n";

const KAP_RULES = [
  { id: "KAP-01", zh: "可发现", en: "Discoverable", descZh: "非空业务操作清单（capabilities.json），保留协议方法不计作业务操作。", descEn: "Non-empty declared business action list; reserved kap.* control frames excluded." },
  { id: "KAP-02", zh: "可理解", en: "Understandable", descZh: "完整标题、描述、封闭 JSON Schema 2020-12、错误码、类型化样例及人类/Agent 双指南。", descEn: "Titles, descriptions, closed JSON Schema 2020-12 subset, errors, examples, user & agent docs." },
  { id: "KAP-03", zh: "可执行", en: "Executable", descZh: "所有用户可见业务功能均支持直接语义调用，严禁坐标/截图/界面文本解析模拟。", descEn: "Direct semantic invocation for every user feature; zero coordinate clicking or screen scraping." },
  { id: "KAP-04", zh: "可观察", en: "Observable", descZh: "每次会话核验 kap.hello、kap.describe、kap.health、kap.state 与 kap.events。", descEn: "Per-invocation handshake checks identity, action set, health, state, and empty offline events." },
  { id: "KAP-05", zh: "可验证", en: "Verifiable", descZh: "每个功能绑定动作与 conformance.json 用例，真实返回值匹配 Schema 与期望输出。", descEn: "Every feature binds actions and executable conformance cases with exact schema/value assertions." },
  { id: "KAP-06", zh: "可控制", en: "Controllable", descZh: "强制限时、1 MiB 帧长、独立离线 KNix 进程与显式 kap.shutdown 关闭确认。", descEn: "Strict timeouts, 1 MiB frame cap, isolated offline KNix process, and explicit kap.shutdown." },
  { id: "KAP-07", zh: "已授权", en: "Authorized", descZh: "独立审核签发证书 + 本地信任策略 + 精确归档摘要的桌面审批，禁止静默绕过。", descEn: "Independent certification + local trust policy + desktop approval bound to full archive SHA-256." },
  { id: "KAP-08", zh: "可恢复", en: "Recoverable", descZh: "安装/升级失败不切换当前版本，保留上一版本摘要，回滚与恢复均重新核验。", descEn: "Atomic receipt swaps; rollback and restore re-run full signature and trust verification." },
  { id: "KAP-09", zh: "可追溯", en: "Traceable", descZh: "发布者 Ed25519 签名、独立审核证据摘要、本机认证回执与 CLI 请求 ID。", descEn: "Publisher Ed25519 signatures, reviewer evidence digests, HMAC receipts, and CLI request IDs." },
  { id: "KAP-10", zh: "兼容", en: "Compatible", descZh: "严格协议版本、包格式、CPU 架构与能力匹配，未知字段与未支持权限默认拒绝。", descEn: "Exact protocol/format/arch matching; unknown fields and unsupported permissions fail closed." },
];

export function ProtocolPage() {
  const { t } = useI18n();

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={t("KAP v1 应用准入协议", "Kense Application Protocol (KAP v1)")}
        description={t(
          "Kense OS 子系统（KRun + KNix）对所有 AI Native 持久应用执行的统一准入、离线沙箱执行与桌面审批规范。",
          "Unified admission, offline KNix sandbox execution, and desktop approval specification enforced for every Kense OS Subsystem app.",
        )}
        extra={
          <Link to="/submit" className="no-underline">
            <Button size="sm" variant="primary">{t("提交符合规范的应用", "Submit Compliant App")}</Button>
          </Link>
        }
      />

      <section>
        <div className="kstore-section-head">
          <h2>{t("KAP-01 至 KAP-10 强制规则", "Mandatory Rules (KAP-01 .. KAP-10)")}</h2>
          <Badge variant="dot" status="success">kense-os.kap.v1</Badge>
        </div>
        <div className="kstore-table-wrap">
          <table className="kstore-table">
            <thead>
              <tr>
                <th>{t("编号", "Rule")}</th>
                <th>{t("原则", "Requirement")}</th>
                <th>{t("Kense OS 子系统执行方式", "Enforcement in Kense OS Subsystem")}</th>
              </tr>
            </thead>
            <tbody>
              {KAP_RULES.map((r) => (
                <tr key={r.id}>
                  <td className="font-mono text-xs font-semibold text-fg-default">{r.id}</td>
                  <td><Badge color="gray">{t(r.zh, r.en)}</Badge></td>
                  <td className="text-xs text-fg-muted">{t(r.descZh, r.descEn)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="flex flex-col gap-2">
          <h3 className="m-0 text-sm font-semibold text-fg-default">
            {t(".kapp 规范目录结构", "Canonical .kapp Package Layout")}
          </h3>
          <CodeSnippet
            label="apps/<category>/<app-id>/"
            code={`apps/<category>/<app-id>/
├── k.kcl                           # Pure-K 0.9.3 package (zero vendor/)
├── store.json                      # KStore catalog metadata (zh/en)
├── src/main.k                      # Pure-K KAP v1 binary + requires/ensures proofs
└── package/
    ├── manifest.json               # kense-os.app.v2 + kense-os.kap.v1 + Ed25519 publisher
    ├── capabilities.json           # Typed actions, errors & examples
    ├── features.json               # UI-to-action-to-test traceability
    ├── permissions.json            # Explicit permissions declaration
    ├── schemas/*.json              # Closed JSON Schema 2020-12 subset
    ├── tests/conformance.json      # Executable conformance vectors
    └── docs/{user.md,agent.md}     # Human & AI Agent guides`}
          />
        </div>

        <div className="flex flex-col gap-2">
          <h3 className="m-0 text-sm font-semibold text-fg-default">
            {t("标准 8 帧 JSONL 控制握手", "Standard 8-Frame JSONL Control Handshake")}
          </h3>
          <CodeSnippet
            label="stdin / stdout · UTF-8 JSONL (<= 1 MiB/frame)"
            code={`{"protocol":"kense-os.kap.v1","requestId":1,"method":"kap.hello","params":{...}}
{"protocol":"kense-os.kap.v1","requestId":2,"method":"kap.describe","params":{}}
{"protocol":"kense-os.kap.v1","requestId":3,"method":"kap.health","params":{}}
{"protocol":"kense-os.kap.v1","requestId":4,"method":"kap.state","params":{}}
{"protocol":"kense-os.kap.v1","requestId":5,"method":"kap.events","params":{}}
{"protocol":"kense-os.kap.v1","requestId":6,"method":"kap.validate","params":{"action":"...","input":{...}}}
{"protocol":"kense-os.kap.v1","requestId":7,"method":"kap.invoke","params":{"action":"...","input":{...}}}
{"protocol":"kense-os.kap.v1","requestId":8,"method":"kap.shutdown","params":{}}`}
          />
        </div>
      </section>
    </div>
  );
}
