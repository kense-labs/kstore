# AGENTS.md — KStore Monorepo Guidelines

KStore (`git@github.com:kense-labs/kstore.git`) is the monorepo for AI-Native applications built for the **Kense OS Subsystem** (`KRun + KNix + KAP v1`), together with the KStack-styled web catalog (`web/`) and Pure-K static server (`server/`).

## Directory Layout

- `categories.json` — Canonical 10-category taxonomy (`office`, `games`, `tools`, `finance`, `dev`, `ai`, `data`, `security`, `media`, `education`).
- `apps/<category>/<app-id>/` — Real, production AI-Native application packages (no toy or placeholder apps):
  - `k.kcl` — Pure-K package descriptor (`toolchain { version = "0.9.3" }`, zero `vendor/`).
  - `src/main.k` — Pure-K implementation of `kense-os.kap.v1` JSONL control protocol with `requires`/`ensures` formal contracts.
  - `package/manifest.json` — `kense-os.app.v2` manifest (`protocol: "kense-os.kap.v1"`, real Ed25519 publisher hex — all-zero placeholder keys are rejected).
  - `package/capabilities.json` — `kense-os.capabilities.v1` typed action descriptors and examples.
  - `package/features.json` — `kense-os.features.v1` UI-to-action-to-test traceability map.
  - `package/permissions.json` — `kense-os.permissions.v1` explicit permission list.
  - `package/schemas/*.json` — Local JSON Schema 2020-12 subset definitions.
  - `package/tests/conformance.json` — `kense-os.conformance.v1` executable test vectors.
  - `package/docs/user.md` & `package/docs/agent.md` — Human and AI Agent usage guides.
  - `store.json` — KStore catalog metadata (bilingual zh/en title, tagline, description, category, tags, icon).
- `server/` — Pure-K static HTTP server serving `web/dist/` locally.
- `scripts/build-catalog.mjs` — Validates all `apps/*/*/` packages and generates `web/src/generated/catalog.json` and `web/public/catalog.json`.
- `scripts/verify-apps.mjs` — Runs `k verify --solver builtin --stats`, builds every Pure-K app, and executes every vector in `package/tests/conformance.json` over the real KAP v1 JSONL protocol.
- `web/` — KStack-styled React 19 + TypeScript + Tailwind 4 + Zeron design token storefront.

## Verification Gates

Run `make check` before committing:
1. `node scripts/build-catalog.mjs --check`
2. `node scripts/verify-apps.mjs`
3. `k verify server/main.k --solver builtin --stats`
4. `cd web && npm test && npm run build`
