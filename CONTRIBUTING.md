# Contributing to KStore

KStore is the official AI-Native application monorepo for the **Kense OS Subsystem** (`KRun + KNix + KAP v1`).

## Adding a Real Application

Only submit real, functional AI-Native applications — placeholder stubs and all-zero publisher keys are rejected by CI.

1. Pick a category from `categories.json`: `office`, `games`, `tools`, `finance`, `dev`, `ai`, `data`, `security`, `media`, or `education`.
2. Scaffold with `kense app init` and place the application under `apps/<category>/<app-id>/` (ID must match `^[a-z0-9][a-z0-9-]{0,23}$`):
   - `k.kcl` (`toolchain { version = "0.9.3" }`, zero `vendor/`).
   - `src/main.k` implementing `kense-os.kap.v1` JSONL frames with `requires`/`ensures` formal contracts.
   - `package/manifest.json` (`kense-os.app.v2`, `kense-os.kap.v1`, real Ed25519 publisher key).
   - `package/capabilities.json`, `package/features.json`, `package/permissions.json`.
   - `package/schemas/*.json` (local closed JSON Schema 2020-12 subset).
   - `package/tests/conformance.json` covering every action.
   - `package/docs/user.md` and `package/docs/agent.md`.
   - `store.json` with bilingual `zh`/`en` display metadata.
3. Run `make check` to validate the catalog, run `k verify --solver builtin --stats`, execute every KAP conformance test against the compiled binary, and build the website.
