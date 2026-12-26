import assert from "node:assert/strict";
import test from "node:test";
import { catalog, filterApps, getCategoryById } from "../src/data/catalog.ts";

test("catalog defines all 10 standard categories with bilingual names and descriptions", () => {
  const expected = [
    "office",
    "games",
    "tools",
    "finance",
    "dev",
    "ai",
    "data",
    "security",
    "media",
    "education",
  ];
  const actual = catalog.categories.map((c) => c.id);
  assert.deepEqual(actual, expected);
  for (const cat of catalog.categories) {
    assert.ok(cat.name.zh.length > 0 && cat.name.en.length > 0);
    assert.ok(cat.short.zh.length > 0 && cat.short.en.length > 0);
    assert.ok(cat.description.zh.length > 0 && cat.description.en.length > 0);
    assert.equal(cat.appCount, catalog.apps.filter((a) => a.category === cat.id).length);
  }
  assert.equal(catalog.stats.totalCategories, 10);
  assert.equal(catalog.stats.totalApps, catalog.apps.length);
});

test("filterApps stays consistent with category metadata and empty queries", () => {
  for (const cat of catalog.categories) {
    assert.equal(filterApps({ category: cat.id }).length, getCategoryById(cat.id)?.appCount);
  }
  assert.equal(filterApps({ category: "all" }).length, catalog.apps.length);
  assert.equal(filterApps({ query: "nonexistent-app-xyz" }).length, 0);
});

test("ktrade finance plugin is indexed with ICON-01..06 SVG, 4 KAP actions, and 6 conformance cases", () => {
  const ktrade = catalog.apps.find((a) => a.id === "ktrade");
  assert.ok(ktrade, "expected apps/finance/ktrade in generated catalog");
  assert.equal(ktrade.category, "finance");
  assert.equal(ktrade.icon, "package/assets/icon.svg");
  assert.ok(ktrade.iconSvg && ktrade.iconSvg.includes('viewBox="0 0 64 64"'));
  assert.equal(ktrade.actions.length, 4);
  assert.equal(ktrade.conformance.length, 6);
  assert.ok(ktrade.runtime.contracts.total > 0);
  assert.equal(filterApps({ category: "finance", query: "pine" }).length, 1);
});
