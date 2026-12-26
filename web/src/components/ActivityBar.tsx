import type { KeyboardEvent } from "react";
import { GithubIcon, MoonIcon, SearchIcon, SunIcon } from "./Icons";
import { REPO_URL } from "../data/catalog";
import type { Lang } from "../i18n";

export type ActivityWorkspace = "discover" | "categories" | "protocol";

interface Props {
  active: ActivityWorkspace;
  onSelect: (ws: ActivityWorkspace) => void;
  lang: Lang;
  dark: boolean;
  onSearch: () => void;
  onTheme: () => void;
}

const WORKSPACES: { id: ActivityWorkspace; zh: string; en: string; path: [string, string?] }[] = [
  {
    id: "discover",
    zh: "商店",
    en: "Store",
    path: ["M3 10 12 2.8 21 10V20a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1Z"],
  },
  {
    id: "categories",
    zh: "分类",
    en: "Categories",
    path: ["M3 3h7v7H3Z M14 3h7v7h-7Z M3 14h7v7H3Z M14 14h7v7h-7Z"],
  },
  {
    id: "protocol",
    zh: "协议",
    en: "Protocol",
    path: ["M5 4h14a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3Z", "m7 9 3 3-3 3m6 0h4"],
  },
];

function moveFocus(event: KeyboardEvent<HTMLDivElement>) {
  const buttons = Array.from(event.currentTarget.querySelectorAll<HTMLElement>("button, a"));
  const i = buttons.indexOf(event.target as HTMLElement);
  if (i < 0) return;
  const next = ({ ArrowUp: i - 1, ArrowDown: i + 1, Home: 0, End: buttons.length - 1 } as Record<string, number>)[event.key];
  if (next === undefined) return;
  event.preventDefault();
  buttons[(next + buttons.length) % buttons.length]?.focus();
}

/**
 * Unified 48px full-height ActivityBar mirroring kstack/ui/src/app/ActivityBar.tsx.
 */
export function ActivityBar({ active, onSelect, lang, dark, onSearch, onTheme }: Props) {
  const en = lang === "en";

  return (
    <div
      className="kstack-activity"
      role="toolbar"
      aria-orientation="vertical"
      aria-label={en ? "Workspaces" : "工作区"}
      onKeyDown={moveFocus}
    >
      <button
        type="button"
        title={en ? "Search · ⌘K" : "搜索 · ⌘K"}
        aria-label={en ? "Search" : "搜索"}
        onClick={onSearch}
      >
        <SearchIcon size={18} strokeWidth={1.75} />
      </button>

      {WORKSPACES.map((ws) => {
        const label = en ? ws.en : ws.zh;
        return (
          <button
            key={ws.id}
            type="button"
            data-activity={ws.id}
            title={label}
            aria-label={label}
            aria-pressed={active === ws.id}
            onClick={() => onSelect(ws.id)}
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              aria-hidden="true"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinejoin="round"
              strokeLinecap="round"
              fill="none"
            >
              <path d={ws.path[0]} />
              {ws.path[1] && <path d={ws.path[1]} />}
            </svg>
          </button>
        );
      })}

      <div className="activity-spacer" />

      <button
        type="button"
        title={en ? "Toggle theme" : "切换深浅主题"}
        aria-label={en ? "Toggle theme" : "切换主题"}
        aria-pressed={dark}
        onClick={onTheme}
      >
        {dark ? <SunIcon size={18} strokeWidth={1.75} /> : <MoonIcon size={18} strokeWidth={1.75} />}
      </button>

      <a
        href={REPO_URL}
        target="_blank"
        rel="noreferrer"
        className="activity-btn"
        title="GitHub · kense-labs/kstore"
        aria-label="GitHub repository"
      >
        <GithubIcon size={18} strokeWidth={1.75} />
      </a>
    </div>
  );
}
