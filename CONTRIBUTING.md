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
   - `package/assets/icon.svg` (optional custom app icon conforming to `ICON-01`..`ICON-06` below).
   - `store.json` with bilingual `zh`/`en` display metadata.
3. Run `make check` to validate the catalog, run `k verify --solver builtin --stats`, execute every KAP conformance test against the compiled binary, and build the website.

## Application Icon Specification (`Kense App Icon v1` / `ICON-01`..`ICON-06`)

All store applications follow the same sculpted geometric icon grammar as Kense's core products:

- **`ICON-01` Path & Size Budget**: Custom app icons live at `package/assets/icon.svg`, pure UTF-8 SVG, `<= 16 KiB` (`16384` bytes).
- **`ICON-02` Canvas & Safe Area**: Root `<svg>` must declare `viewBox="0 0 64 64"` and `fill="none"`. Keep primary artwork within the `52×52` optical safe area (`6..58`, `6px` margin) with rounded geometry (`rx="10"`..`14"`).
- **`ICON-03` Kense 3-Layer Sculpted Grammar**: Use 3-stop industrial depth (lower 4px bevel base, primary anodized face, subtle top highlight) + crisp foreground symbol (`stroke-width >= 2.5px` in 64×64 space); avoid tiny hairline noise or embedded text.
- **`ICON-04` Light & Dark Surface Parity**: Artwork must remain legible (`>= 3:1` edge separation) on both light porcelain (`#f6f6f5`) and dark obsidian (`#15171b`) plinths.
- **`ICON-05` Zero Unsafe Constructs (Fail-Closed)**: `<script>`, `on*` handlers, `<foreignObject>`, `<style>`, `<animate>`, `javascript:`, and external `http(s)://` references are rejected by `scripts/build-catalog.mjs --check`.
- **`ICON-06` Declaration**: Set `"icon": "package/assets/icon.svg"` in `store.json` for a bespoke icon, or select one of the canonical KStore keys validated by `build-catalog.mjs`.
