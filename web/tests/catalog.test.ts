import assert from "node:assert/strict";
import test from "node:test";
import { catalog, filterApps, getCategoryById } from "../src/data/catalog.ts";
import { simulateKapInvoke } from "../src/data/kapSimulator.ts";

test("catalog exposes all 8 expected categories with non-empty apps", () => {
  const expected = ["office", "games", "tools", "finance", "dev", "ai", "data", "security"];
  const actual = catalog.categories.map((c) => c.id);
  assert.deepEqual(actual, expected);
  for (const cat of catalog.categories) {
    assert.ok(cat.appCount >= 2, `Category ${cat.id} should have >= 2 apps`);
    assert.ok(cat.name.zh.length > 0 && cat.name.en.length > 0);
  }
  assert.equal(catalog.stats.totalApps, catalog.apps.length);
  assert.ok(catalog.apps.length >= 16);
});

test("filterApps filters accurately by category, Chinese/English name, and KAP action id", () => {
  const financeApps = filterApps({ category: "finance" });
  assert.equal(financeApps.length, getCategoryById("finance")?.appCount);
  assert.ok(financeApps.some((a) => a.id === "ledger-math"));

  const byZh = filterApps({ query: "棋局" });
  assert.equal(byZh.length, 1);
  assert.equal(byZh[0].id, "chess-eval");

  const byAction = filterApps({ query: "net.ip_in_cidr" });
  assert.equal(byAction.length, 1);
  assert.equal(byAction[0].id, "cidr-guard");
});

test("browser KAP simulator matches every conformance vector of all 16 Pure-K apps", () => {
  let checked = 0;
  for (const app of catalog.apps) {
    for (const tc of app.conformance) {
      const sim = simulateKapInvoke(tc.action, tc.input);
      assert.equal(sim.ok, true, `${app.id}/${tc.id} should succeed`);
      assert.equal(sim.responseFrame.ok, true);
      assert.deepEqual(
        sim.responseFrame.result,
        tc.output,
        `Simulator output mismatch for ${app.id}/${tc.id}`,
      );
      checked += 1;
    }
  }
  assert.equal(checked, catalog.stats.totalConformanceCases);
});
