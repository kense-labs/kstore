#!/usr/bin/env node
/**
 * End-to-end verification of every Pure-K KAP v1 application in apps/<category>/<id>/:
 *   1. Native formal verification: `k verify src/main.k --solver builtin --stats`
 *   2. Native compilation: `k build src/main.k -o build/apps/<id>`
 *   3. Real KAP v1 JSONL protocol execution (kap.hello -> kap.describe -> kap.health ->
 *      kap.state -> kap.events -> kap.validate -> kap.invoke -> kap.shutdown) for every
 *      conformance vector in package/tests/conformance.json.
 */
import fs from "node:fs";
import path from "node:path";
import { execFileSync, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const outDir = path.join(rootDir, "build/apps");
fs.mkdirSync(outDir, { recursive: true });

function deepEqual(a, b) {
  if (a === b) return true;
  if (typeof a !== typeof b || a === null || b === null) return false;
  if (Array.isArray(a) || Array.isArray(b)) {
    if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false;
    return a.every((v, i) => deepEqual(v, b[i]));
  }
  if (typeof a === "object") {
    const ka = Object.keys(a).sort();
    const kb = Object.keys(b).sort();
    if (ka.length !== kb.length || !ka.every((k, i) => k === kb[i])) return false;
    return ka.every((k) => deepEqual(a[k], b[k]));
  }
  return false;
}

function runKapCase(binPath, manifest, capabilities, testCase) {
  const frames = [
    {
      protocol: "kense-os.kap.v1",
      requestId: 1,
      method: "kap.hello",
      params: { instanceId: "kstore-verify", generation: 1, digest: "0".repeat(64) },
    },
    { protocol: "kense-os.kap.v1", requestId: 2, method: "kap.describe", params: {} },
    { protocol: "kense-os.kap.v1", requestId: 3, method: "kap.health", params: {} },
    { protocol: "kense-os.kap.v1", requestId: 4, method: "kap.state", params: {} },
    { protocol: "kense-os.kap.v1", requestId: 5, method: "kap.events", params: {} },
    {
      protocol: "kense-os.kap.v1",
      requestId: 6,
      method: "kap.validate",
      params: { action: testCase.action, input: testCase.input },
    },
    {
      protocol: "kense-os.kap.v1",
      requestId: 7,
      method: "kap.invoke",
      params: { action: testCase.action, input: testCase.input },
    },
    { protocol: "kense-os.kap.v1", requestId: 8, method: "kap.shutdown", params: {} },
  ];

  const stdin = frames.map((f) => JSON.stringify(f)).join("\n") + "\n";
  const res = spawnSync(binPath, [], { input: stdin, encoding: "utf8", timeout: 10000 });
  if (res.status !== 0) {
    throw new Error(`exit=${res.status} stderr=${res.stderr} stdout=${res.stdout}`);
  }
  const lines = res.stdout.trim().split("\n").filter(Boolean);
  if (lines.length !== frames.length) {
    throw new Error(`expected ${frames.length} KAP frames, got ${lines.length}: ${res.stdout}`);
  }
  const replies = lines.map((line) => JSON.parse(line));
  for (let i = 0; i < replies.length; i++) {
    const rep = replies[i];
    if (rep.protocol !== "kense-os.kap.v1" || rep.requestId !== i + 1 || rep.ok !== true) {
      throw new Error(`frame ${i + 1} failed: ${JSON.stringify(rep)}`);
    }
  }
  if (replies[0].result.id !== manifest.id || replies[0].result.version !== manifest.version) {
    throw new Error(`kap.hello identity mismatch: ${JSON.stringify(replies[0].result)}`);
  }
  const expectedActions = capabilities.actions.map((a) => a.id).sort();
  const actualActions = [...(replies[1].result.actions || [])].sort();
  if (!deepEqual(actualActions, expectedActions)) {
    throw new Error(`kap.describe mismatch: expected ${JSON.stringify(expectedActions)}, got ${JSON.stringify(actualActions)}`);
  }
  if (replies[2].result.healthy !== true) throw new Error("kap.health not healthy");
  if (!Array.isArray(replies[4].result.events) || replies[4].result.events.length !== 0) {
    throw new Error("kap.events must be empty for offline query profile");
  }
  if (replies[5].result.valid !== true) throw new Error(`kap.validate failed: ${JSON.stringify(replies[5])}`);
  if (!deepEqual(replies[6].result, testCase.output)) {
    throw new Error(
      `case "${testCase.id}" output mismatch:\n  expected: ${JSON.stringify(testCase.output)}\n  actual:   ${JSON.stringify(replies[6].result)}`,
    );
  }
  if (replies[7].result.stopped !== true) throw new Error("kap.shutdown not stopped");
}

function main() {
  const filterArg = process.argv[2];
  const appsRoot = path.join(rootDir, "apps");
  const appPaths = [];
  for (const cat of fs.readdirSync(appsRoot).sort()) {
    const catDir = path.join(appsRoot, cat);
    if (!fs.statSync(catDir).isDirectory()) continue;
    for (const app of fs.readdirSync(catDir).sort()) {
      const appDir = path.join(catDir, app);
      if (!fs.statSync(appDir).isDirectory()) continue;
      if (filterArg && app !== filterArg && `${cat}/${app}` !== filterArg) continue;
      appPaths.push(appDir);
    }
  }

  let totalProved = 0;
  let totalSmt = 0;
  let totalCases = 0;

  for (const appDir of appPaths) {
    const rel = path.relative(rootDir, appDir);
    const src = path.join(appDir, "src/main.k");
    const manifest = JSON.parse(fs.readFileSync(path.join(appDir, "package/manifest.json"), "utf8"));
    const capabilities = JSON.parse(fs.readFileSync(path.join(appDir, "package/capabilities.json"), "utf8"));
    const conformance = JSON.parse(fs.readFileSync(path.join(appDir, "package/tests/conformance.json"), "utf8"));
    const binPath = path.join(outDir, manifest.id);

    // 1. Formal verification
    const verifyOut = execFileSync("k", ["verify", src, "--solver", "builtin", "--stats"], {
      cwd: rootDir,
      encoding: "utf8",
    });
    const m = verifyOut.match(
      /summary:\s+compiler_proved=(\d+)\s+smt_verified=(\d+)\s+cached=(\d+)\s+counterexamples=(\d+)\s+vacuous=(\d+)\s+weak_spec=(\d+)\s+unknown=(\d+)\s+failed=(\d+)/,
    );
    if (!m) {
      throw new Error(`${rel}: unexpected k verify output:\n${verifyOut}`);
    }
    const [, proved, smt, , cex, vac, weak, unk, failed] = m.map(Number);
    if (cex > 0 || vac > 0 || weak > 0 || unk > 0 || failed > 0) {
      throw new Error(`${rel}: k verify gate failed: ${m[0]}`);
    }
    if (smt === 0 && proved === 0) {
      throw new Error(`${rel}: k verify proved zero obligations`);
    }
    totalProved += proved;
    totalSmt += smt;

    // 2. Native build
    execFileSync("k", ["build", src, "-o", binPath], { cwd: rootDir, stdio: "pipe" });

    // 3. Conformance execution
    for (const tc of conformance.cases) {
      runKapCase(binPath, manifest, capabilities, tc);
      totalCases += 1;
    }

    console.log(
      `[PASS] ${rel} (v${manifest.version}) — verify: proved=${proved} smt=${smt}, conformance: ${conformance.cases.length}/${conformance.cases.length}`,
    );
  }

  console.log(
    `\nAll ${appPaths.length} Pure-K KAP v1 apps verified: compiler_proved=${totalProved}, smt_verified=${totalSmt}, conformance_cases=${totalCases}/${totalCases}.`,
  );
}

main();
