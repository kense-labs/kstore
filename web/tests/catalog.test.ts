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
