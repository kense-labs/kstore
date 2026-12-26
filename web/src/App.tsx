import { useEffect, useState } from "react";
import { BrowserRouter, Link, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { ActivityBar, type ActivityWorkspace } from "./components/ActivityBar";
import { AppSidebar } from "./components/AppSidebar";
import { GithubIcon, GlobeIcon, MenuIcon } from "./components/Icons";
import { Button } from "./components/Primitives";
import { QuickJumpPalette } from "./components/QuickJumpPalette";
import { REPO_URL } from "./data/catalog";
import { I18nProvider, useI18n } from "./i18n";
import { AppDetailPage } from "./pages/AppDetailPage";
import { CategoryBrowsePage } from "./pages/CategoryBrowsePage";
import { ProtocolPage } from "./pages/ProtocolPage";
import { StoreHomePage } from "./pages/StoreHomePage";
import { SubmitAppPage } from "./pages/SubmitAppPage";

function readDarkTheme() {
  try {
    return document.documentElement.dataset.theme === "dark" || document.documentElement.classList.contains("dark");
  } catch {
    return false;
  }
}

function applyTheme(dark: boolean) {
  const mode = dark ? "dark" : "light";
  document.documentElement.dataset.theme = mode;
  document.documentElement.classList.toggle("dark", dark);
  document.documentElement.style.colorScheme = mode;
  try {
    localStorage.setItem("kstore.theme", mode);
  } catch {
    // ignore storage errors
  }
}

function workspaceForPath(pathname: string): ActivityWorkspace {
  if (pathname.startsWith("/protocol") || pathname.startsWith("/submit")) return "protocol";
  if (pathname.startsWith("/categories/")) return "categories";
  return "discover";
}

function StoreShell() {
  const { pathname } = useLocation();
  const { lang, setLang, t } = useI18n();
  const [dark, setDark] = useState(readDarkTheme);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [workspaceOverride, setWorkspaceOverride] = useState<ActivityWorkspace | null>(null);

  useEffect(() => {
    setWorkspaceOverride(null);
  }, [pathname]);

  const activeWorkspace = workspaceOverride ?? workspaceForPath(pathname);

  const toggleTheme = () => {
    const next = !dark;
    setDark(next);
    applyTheme(next);
  };

  const baseUrl = import.meta.env.BASE_URL || "/";
  const wordmarkSrc = `${baseUrl}assets/${dark ? "kstore-wordmark-dark.svg" : "kstore-wordmark.svg"}`;

  return (
    <div className="app-shell">
      <ActivityBar
        active={activeWorkspace}
        onSelect={(ws) => setWorkspaceOverride(ws)}
        lang={lang}
        dark={dark}
        onSearch={() => setPaletteOpen(true)}
        onTheme={toggleTheme}
      />

      <header className="app-header">
        <div className="app-header-start">
          <button
            type="button"
            aria-label={t("打开菜单", "Open menu")}
            onClick={() => setMobileMenu(true)}
            className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md border border-border-subtle bg-surface-floating text-fg-default lg:hidden"
          >
            <MenuIcon size={15} />
          </button>
          <Link to="/" className="app-brand">
            <img src={wordmarkSrc} alt="KStore" className="app-brand-logo" />
          </Link>
        </div>

        <div className="app-header-actions">
          <QuickJumpPalette open={paletteOpen} onOpenChange={setPaletteOpen} />

          <Button
            size="sm"
            variant="ghost"
            onClick={() => setLang(lang === "zh" ? "en" : "zh")}
            aria-label={t("切换语言", "Switch language")}
          >
            <GlobeIcon size={15} />
            <span>{lang === "zh" ? "中文" : "EN"}</span>
          </Button>

          <a
            href={REPO_URL}
            target="_blank"
            rel="noreferrer"
            className="hidden sm:inline-flex items-center gap-1.5 h-7 rounded-[6px] border border-border bg-surface-floating px-2.5 text-xs font-medium text-fg-default no-underline hover:bg-hover"
          >
            <GithubIcon size={14} />
            <span>kense-labs/kstore</span>
          </a>
        </div>
      </header>

      <div className="app-body">
        <AppSidebar
          workspace={activeWorkspace}
          mobileOpen={mobileMenu}
          onCloseMobile={() => setMobileMenu(false)}
        />
        <main className="app-content">
          <div className="app-page">
            <Routes>
              <Route path="/" element={<StoreHomePage />} />
              <Route path="/apps" element={<CategoryBrowsePage />} />
              <Route path="/featured" element={<CategoryBrowsePage featuredOnly />} />
              <Route path="/categories/:categoryId" element={<CategoryBrowsePage />} />
              <Route path="/apps/:appId" element={<AppDetailPage />} />
              <Route path="/protocol" element={<ProtocolPage />} />
              <Route path="/submit" element={<SubmitAppPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </div>
        </main>
      </div>
    </div>
  );
}

export default function App() {
  const basename = (import.meta.env.BASE_URL || "/").replace(/\/+$/, "") || "/";
  return (
    <I18nProvider>
      <BrowserRouter basename={basename === "/" ? undefined : basename}>
        <StoreShell />
      </BrowserRouter>
    </I18nProvider>
  );
}
