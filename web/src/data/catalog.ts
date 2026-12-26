import rawCatalog from "../generated/catalog.json";

export interface BilingualText {
  zh: string;
  en: string;
}

export interface StoreCategory {
  id: string;
  icon: string;
  badgeColor: string;
  name: BilingualText;
  short: BilingualText;
  description: BilingualText;
  appCount: number;
}

export interface KapActionExample {
  input: Record<string, unknown>;
  output: Record<string, unknown>;
}

export interface KapAction {
  id: string;
  title: string;
  description: string;
  kind: string;
  input: string;
  output: string;
  permissions: string[];
  effects: string[];
  supportsDryRun: boolean;
  idempotency: string;
  execution: string;
  errors: string[];
  examples: KapActionExample[];
}

export interface KapFeature {
  id: string;
  name: string;
  gui: string;
  actions: string[];
  tests: string[];
}

export interface KapConformanceCase {
  id: string;
  action: string;
  input: Record<string, unknown>;
  output: Record<string, unknown>;
}

export interface StoreApp {
  id: string;
  version: string;
  category: string;
  path: string;
  sourcePath: string;
  name: BilingualText;
  tagline: BilingualText;
  description: BilingualText;
  icon: string;
  iconSvg?: string;
  featured: boolean;
  subsystem: string;
  tags: string[];
  maintainer: string;
  license: string;
  status: string;
  runtime: {
    schema: string;
    protocol: string;
    entry: string;
    surface: string;
    network: string;
    permissions: string[];
    language: string;
    loc: number;
    contracts: {
      requires: number;
      ensures: number;
      invariant: number;
      total: number;
    };
  };
  actions: KapAction[];
  features: KapFeature[];
  schemas: Record<string, unknown>;
  conformance: KapConformanceCase[];
  docs: {
    user: string;
    agent: string;
  };
}

export interface StoreCatalog {
  schema: string;
  repository: string;
  protocol: string;
  stats: {
    totalApps: number;
    totalCategories: number;
    totalActions: number;
    totalConformanceCases: number;
    totalFormalContracts: number;
  };
  categories: StoreCategory[];
  apps: StoreApp[];
}

export const catalog: StoreCatalog = rawCatalog as StoreCatalog;

export const REPO_URL = "https://github.com/kense-labs/kstore";

export function getCategoryById(id: string): StoreCategory | undefined {
  return catalog.categories.find((c) => c.id === id);
}

export function getAppById(id: string): StoreApp | undefined {
  return catalog.apps.find((a) => a.id === id);
}

export function filterApps(options: {
  category?: string;
  query?: string;
  featuredOnly?: boolean;
}): StoreApp[] {
  const q = (options.query ?? "").trim().toLowerCase();
  return catalog.apps.filter((app) => {
    if (options.category && options.category !== "all" && app.category !== options.category) {
      return false;
    }
    if (options.featuredOnly && !app.featured) {
      return false;
    }
    if (!q) return true;
    const cat = getCategoryById(app.category);
    const haystack = [
      app.id,
      app.name.zh,
      app.name.en,
      app.tagline.zh,
      app.tagline.en,
      app.description.zh,
      app.description.en,
      app.subsystem,
      cat?.name.zh ?? "",
      cat?.name.en ?? "",
      ...app.tags,
      ...app.actions.map((a) => `${a.id} ${a.title}`),
    ]
      .join(" ")
      .toLowerCase();
    return haystack.includes(q);
  });
}

export function buildInstallCommands(app: StoreApp): {
  clone: string;
  verify: string;
  approval: string;
  install: string;
  invoke: string;
} {
  const sample = app.actions[0];
  const sampleInput = sample?.examples[0]?.input ?? {};
  return {
    clone: `git clone git@github.com:kense-labs/kstore.git && cd kstore/${app.path}`,
    verify: `k verify src/main.k --solver builtin --stats && kense app validate build/${app.id}.kapp --json`,
    approval: `kense approval request build/${app.id}.kapp --json`,
    install: `kense app install build/${app.id}.kapp --json`,
    invoke: `kense app invoke ${app.id} ${sample?.id ?? "action"} --input '${JSON.stringify(sampleInput)}' --json`,
  };
}
