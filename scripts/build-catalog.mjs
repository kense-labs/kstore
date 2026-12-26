#!/usr/bin/env node
/**
 * Scans apps/<category>/<app-id>/ across the KStore monorepo, validates all
 * KAP v1 package contracts & category bindings, and generates:
 *   - web/src/generated/catalog.json (bundled into the KStore UI)
 *   - web/public/catalog.json        (published machine-readable store index)
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const checkOnly = process.argv.includes("--check");
const allowUnsigned = process.argv.includes("--allow-unsigned");

const KAP_ID_RE = /^[a-z0-9][a-z0-9-]{0,23}$/;
const SEMVER_RE = /^(0|[1-9][0-9]{0,8})\.(0|[1-9][0-9]{0,8})\.(0|[1-9][0-9]{0,8})$/;
const ACTION_ID_RE = /^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*)+$/;
const HEX64_RE = /^[0-9a-f]{64}$/;
const ZERO_HEX64 = "0".repeat(64);
export const ICON_MAX_BYTES = 16384;
export const CANONICAL_ICONS = new Set([
  "briefcase", "file-text", "table",
  "gamepad", "chess", "dice",
  "wrench", "clock", "type",
  "finance", "landmark", "trending-up",
  "code", "braces", "git-branch",
  "sparkles", "cpu",
  "chart", "database", "bar-chart",
  "shield", "shield-check", "network",
  "media", "education",
]);

const UNSAFE_SVG_PATTERNS = [
  [/<script\b/i, "ICON-05: <script> is forbidden in app icons"],
  [/<foreignObject\b/i, "ICON-05: <foreignObject> is forbidden in app icons"],
  [/<(?:iframe|object|embed|style|animate|animateTransform|set)\b/i, "ICON-05: active/embedded SVG elements are forbidden"],
  [/\bon[a-z]+\s*=/i, "ICON-05: inline event handlers (on*) are forbidden"],
  [/javascript:/i, "ICON-05: javascript: URLs are forbidden"],
  [/data\s*:\s*text\/html/i, "ICON-05: HTML data URLs are forbidden"],
  [/@import\b|https?:\/\//i, "ICON-05: external network references are forbidden in offline icons"],
];

export function validateIconSvg(svgText) {
  const errs = [];
  if (typeof svgText !== "string" || svgText.trim().length === 0) {
    return ["ICON-01: icon.svg must be non-empty UTF-8 SVG"];
  }
  const bytes = Buffer.byteLength(svgText, "utf8");
  if (bytes > ICON_MAX_BYTES) {
    errs.push(`ICON-01: icon.svg exceeds 16 KiB (${bytes} bytes > ${ICON_MAX_BYTES})`);
  }
  const trimmed = svgText.trim();
  if (!/^<svg\b/i.test(trimmed) || !/<\/svg>\s*$/i.test(trimmed)) {
    errs.push("ICON-01: icon.svg must have a single <svg>...</svg> root");
  }
  if (!/\bviewBox\s*=\s*["']0\s+0\s+64\s+64["']/.test(trimmed)) {
    errs.push('ICON-02: icon.svg must declare viewBox="0 0 64 64"');
  }
  for (const [re, msg] of UNSAFE_SVG_PATTERNS) {
    if (re.test(trimmed)) errs.push(msg);
  }
  return errs;
}

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, "utf8"));
}

function readText(filePath) {
  return fs.readFileSync(filePath, "utf8");
}

function countFormalContracts(kSource) {
  const requiresCount = (kSource.match(/^\s*requires\b/gm) || []).length;
  const ensuresCount = (kSource.match(/^\s*ensures\b/gm) || []).length;
  const invariantCount = (kSource.match(/^\s*invariant\b/gm) || []).length;
  return {
    requires: requiresCount,
    ensures: ensuresCount,
    invariant: invariantCount,
    total: requiresCount + ensuresCount + invariantCount,
  };
}

function main() {
  const categoriesDoc = readJson(path.join(rootDir, "categories.json"));
  if (categoriesDoc.schema !== "kense-store.categories.v1" || !Array.isArray(categoriesDoc.categories)) {
    throw new Error("Invalid categories.json schema");
  }
  const categoryMap = new Map(categoriesDoc.categories.map((c) => [c.id, c]));

  const appsRoot = path.join(rootDir, "apps");
  const apps = [];
  const seenIds = new Set();
  const errors = [];

  if (fs.existsSync(appsRoot)) {
    const categoryDirs = fs
      .readdirSync(appsRoot, { withFileTypes: true })
      .filter((d) => d.isDirectory())
      .map((d) => d.name)
      .sort();

    for (const catDir of categoryDirs) {
      if (!categoryMap.has(catDir)) {
        errors.push(`Unknown category directory: apps/${catDir}`);
        continue;
      }
      const catPath = path.join(appsRoot, catDir);
      const appDirs = fs
        .readdirSync(catPath, { withFileTypes: true })
        .filter((d) => d.isDirectory())
        .map((d) => d.name)
        .sort();

      for (const appDir of appDirs) {
        const appPath = path.join(catPath, appDir);
        const relPath = `apps/${catDir}/${appDir}`;
        const pkgDir = path.join(appPath, "package");

        const requiredFiles = [
          "k.kcl",
          "store.json",
          "src/main.k",
          "package/manifest.json",
          "package/capabilities.json",
          "package/features.json",
          "package/permissions.json",
          "package/tests/conformance.json",
          "package/docs/user.md",
          "package/docs/agent.md",
        ];
        let missing = false;
        for (const req of requiredFiles) {
          if (!fs.existsSync(path.join(appPath, req))) {
            errors.push(`${relPath}: missing required file ${req}`);
            missing = true;
          }
        }
        if (missing) continue;

        const storeMeta = readJson(path.join(appPath, "store.json"));
        const manifest = readJson(path.join(pkgDir, "manifest.json"));
        const capabilities = readJson(path.join(pkgDir, "capabilities.json"));
        const features = readJson(path.join(pkgDir, "features.json"));
        const permissions = readJson(path.join(pkgDir, "permissions.json"));
        const conformance = readJson(path.join(pkgDir, "tests/conformance.json"));
        const userDoc = readText(path.join(pkgDir, "docs/user.md")).trim();
        const agentDoc = readText(path.join(pkgDir, "docs/agent.md")).trim();
        const kSource = readText(path.join(appPath, "src/main.k"));

        if (manifest.schema !== "kense-os.app.v2") errors.push(`${relPath}: manifest.schema must be kense-os.app.v2`);
        if (manifest.protocol !== "kense-os.kap.v1") errors.push(`${relPath}: manifest.protocol must be kense-os.kap.v1`);
        if (!KAP_ID_RE.test(manifest.id || "")) errors.push(`${relPath}: invalid KAP id "${manifest.id}"`);
        if (manifest.id !== appDir) errors.push(`${relPath}: directory name "${appDir}" must match manifest.id "${manifest.id}"`);
        if (seenIds.has(manifest.id)) errors.push(`${relPath}: duplicate app id "${manifest.id}"`);
        seenIds.add(manifest.id);

        if (!SEMVER_RE.test(manifest.version || "")) errors.push(`${relPath}: invalid version "${manifest.version}"`);
        if (!HEX64_RE.test(manifest.publisher || "")) {
          errors.push(`${relPath}: invalid publisher hex`);
        } else if (!allowUnsigned && manifest.publisher === ZERO_HEX64) {
          errors.push(`${relPath}: placeholder all-zero publisher key is not allowed`);
        }
        if (storeMeta.category !== catDir) errors.push(`${relPath}: store.json category "${storeMeta.category}" != dir "${catDir}"`);
        if (capabilities.schema !== "kense-os.capabilities.v1" || !Array.isArray(capabilities.actions) || capabilities.actions.length === 0) {
          errors.push(`${relPath}: capabilities.json must declare >= 1 action`);
        }
        if (features.schema !== "kense-os.features.v1" || !Array.isArray(features.features) || features.features.length === 0) {
          errors.push(`${relPath}: features.json must declare >= 1 feature`);
        }
        if (permissions.schema !== "kense-os.permissions.v1" || !Array.isArray(permissions.permissions)) {
          errors.push(`${relPath}: invalid permissions.json`);
        }
        if (conformance.schema !== "kense-os.conformance.v1" || !Array.isArray(conformance.cases) || conformance.cases.length === 0) {
          errors.push(`${relPath}: conformance.json must declare >= 1 case`);
        }

        const actionIds = new Set();
        const schemas = {};
        for (const action of capabilities.actions || []) {
          if (!ACTION_ID_RE.test(action.id || "")) errors.push(`${relPath}: invalid action id "${action.id}"`);
          actionIds.add(action.id);
          for (const schemaKey of [action.input, action.output]) {
            const schemaPath = path.join(pkgDir, schemaKey);
            if (!fs.existsSync(schemaPath)) {
              errors.push(`${relPath}: missing referenced schema ${schemaKey}`);
            } else if (!schemas[schemaKey]) {
              schemas[schemaKey] = readJson(schemaPath);
            }
          }
        }

        const testIds = new Set((conformance.cases || []).map((c) => c.id));
        const coveredActions = new Set();
        for (const c of conformance.cases || []) {
          if (!actionIds.has(c.action)) errors.push(`${relPath}: conformance case "${c.id}" references unknown action "${c.action}"`);
          coveredActions.add(c.action);
        }
        for (const aid of actionIds) {
          if (!coveredActions.has(aid)) errors.push(`${relPath}: orphan action "${aid}" has no conformance case`);
        }
        for (const feat of features.features || []) {
          for (const aid of feat.actions || []) {
            if (!actionIds.has(aid)) errors.push(`${relPath}: feature "${feat.id}" references unknown action "${aid}"`);
          }
          for (const tid of feat.tests || []) {
            if (!testIds.has(tid)) errors.push(`${relPath}: feature "${feat.id}" references unknown test "${tid}"`);
          }
        }

        const contracts = countFormalContracts(kSource);
        if (contracts.total === 0) {
          errors.push(`${relPath}: src/main.k must include at least one formal requires/ensures contract`);
        }

        // ICON-01..06: Validate custom package/assets/icon.svg or canonical icon key
        const rawIcon = typeof storeMeta.icon === "string" ? storeMeta.icon.trim() : "";
        const defaultSvgPath = path.join(appPath, "package/assets/icon.svg");
        let resolvedIcon = rawIcon || categoryMap.get(catDir).icon;
        let iconSvg;
        if (rawIcon.endsWith(".svg") || (!rawIcon && fs.existsSync(defaultSvgPath))) {
          const iconRel = rawIcon || "package/assets/icon.svg";
          if (iconRel !== "package/assets/icon.svg") {
            errors.push(`${relPath}: ICON-01 custom icon path must be "package/assets/icon.svg", got "${iconRel}"`);
          } else if (!fs.existsSync(defaultSvgPath)) {
            errors.push(`${relPath}: ICON-01 missing declared icon file package/assets/icon.svg`);
          } else {
            const svgRaw = readText(defaultSvgPath);
            const iconErrs = validateIconSvg(svgRaw);
            for (const ie of iconErrs) errors.push(`${relPath}: ${ie}`);
            if (iconErrs.length === 0) {
              resolvedIcon = "package/assets/icon.svg";
              iconSvg = svgRaw.trim();
            }
          }
        } else if (!CANONICAL_ICONS.has(resolvedIcon)) {
          errors.push(`${relPath}: ICON-06 unknown canonical icon key "${resolvedIcon}" (use package/assets/icon.svg or a standard KStore key)`);
        }

        apps.push({
          id: manifest.id,
          version: manifest.version,
          category: catDir,
          path: relPath,
          sourcePath: `${relPath}/src/main.k`,
          name: storeMeta.name,
          tagline: storeMeta.tagline,
          description: storeMeta.description,
          icon: resolvedIcon,
          ...(iconSvg ? { iconSvg } : {}),
          featured: Boolean(storeMeta.featured),
          subsystem: storeMeta.subsystem || "Kense OS Subsystem",
          tags: Array.isArray(storeMeta.tags) ? storeMeta.tags : [],
          maintainer: storeMeta.maintainer || "kense-labs",
          license: storeMeta.license || "Apache-2.0",
          status: storeMeta.status || "verified",
          runtime: {
            schema: manifest.schema,
            protocol: manifest.protocol,
            entry: manifest.entry,
            surface: manifest.surface,
            network: manifest.network,
            permissions: permissions.permissions,
            language: "Pure-K 0.9.3",
            loc: kSource.split("\n").length,
            contracts,
          },
          actions: capabilities.actions,
          features: features.features,
          schemas,
          conformance: conformance.cases,
          docs: {
            user: userDoc,
            agent: agentDoc,
          },
        });
      }
    }
  }

  if (errors.length > 0) {
    console.error("KStore catalog validation failed:");
    for (const err of errors) console.error(`  - ${err}`);
    process.exit(1);
  }

  const catOrder = new Map(categoriesDoc.categories.map((c, idx) => [c.id, idx]));
  apps.sort((a, b) => {
    const ca = catOrder.get(a.category) ?? 99;
    const cb = catOrder.get(b.category) ?? 99;
    if (ca !== cb) return ca - cb;
    return a.id.localeCompare(b.id);
  });

  const categoriesWithCounts = categoriesDoc.categories.map((cat) => ({
    ...cat,
    appCount: apps.filter((a) => a.category === cat.id).length,
  }));

  const stats = {
    totalApps: apps.length,
    totalCategories: categoriesWithCounts.length,
    totalActions: apps.reduce((sum, a) => sum + a.actions.length, 0),
    totalConformanceCases: apps.reduce((sum, a) => sum + a.conformance.length, 0),
    totalFormalContracts: apps.reduce((sum, a) => sum + a.runtime.contracts.total, 0),
  };

  const catalog = {
    schema: "kense-store.catalog.v1",
    repository: "https://github.com/kense-labs/kstore",
    protocol: "kense-os.kap.v1",
    stats,
    categories: categoriesWithCounts,
    apps,
  };

  const serialized = JSON.stringify(catalog, null, 2) + "\n";
  const targets = [
    path.join(rootDir, "web/src/generated/catalog.json"),
    path.join(rootDir, "web/public/catalog.json"),
  ];

  if (checkOnly) {
    for (const target of targets) {
      if (!fs.existsSync(target) || fs.readFileSync(target, "utf8") !== serialized) {
        console.error(`Catalog out of date: ${path.relative(rootDir, target)}. Run: node scripts/build-catalog.mjs`);
        process.exit(1);
      }
    }
    console.log(
      `Catalog OK: ${stats.totalApps} apps across ${stats.totalCategories} categories (${stats.totalActions} KAP actions, ${stats.totalConformanceCases} conformance cases, ${stats.totalFormalContracts} formal contracts).`,
    );
    return;
  }

  for (const target of targets) {
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, serialized, "utf8");
  }
  console.log(
    `Generated catalog: ${stats.totalApps} apps, ${stats.totalCategories} categories, ${stats.totalActions} actions, ${stats.totalConformanceCases} tests, ${stats.totalFormalContracts} contracts.`,
  );
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}
