import type { SVGProps } from "react";

interface IconProps extends SVGProps<SVGSVGElement> {
  size?: number;
  strokeWidth?: number;
}

function Svg({ size = 16, strokeWidth = 1.5, children, ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      {children}
    </svg>
  );
}

export function SearchIcon(p: IconProps) {
  return <Svg {...p}><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></Svg>;
}
export function SunIcon(p: IconProps) {
  return <Svg {...p}><circle cx="12" cy="12" r="4" /><path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41m11.32-11.32 1.41-1.41" /></Svg>;
}
export function MoonIcon(p: IconProps) {
  return <Svg {...p}><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79Z" /></Svg>;
}
export function GlobeIcon(p: IconProps) {
  return <Svg {...p}><circle cx="12" cy="12" r="9" /><path d="M3.6 9h16.8M3.6 15h16.8M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" /></Svg>;
}
export function CopyIcon(p: IconProps) {
  return <Svg {...p}><rect x="9" y="9" width="12" height="12" rx="2" /><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" /></Svg>;
}
export function CheckIcon(p: IconProps) {
  return <Svg {...p}><path d="M20 6 9 17l-5-5" /></Svg>;
}
export function ChevronDownIcon(p: IconProps) {
  return <Svg {...p}><path d="m6 9 6 6 6-6" /></Svg>;
}
export function ChevronRightIcon(p: IconProps) {
  return <Svg {...p}><path d="m9 18 6-6-6-6" /></Svg>;
}
export function CloseIcon(p: IconProps) {
  return <Svg {...p}><path d="M18 6 6 18M6 6l12 12" /></Svg>;
}
export function MenuIcon(p: IconProps) {
  return <Svg {...p}><path d="M4 7h16M4 12h16M4 17h16" /></Svg>;
}
export function ExternalIcon(p: IconProps) {
  return <Svg {...p}><path d="M15 3h6v6M10 14 21 3M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" /></Svg>;
}
export function PlayIcon(p: IconProps) {
  return <Svg {...p}><polygon points="6 4 20 12 6 20 6 4" /></Svg>;
}
export function GridIcon(p: IconProps) {
  return <Svg {...p}><rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" /></Svg>;
}
export function ListIcon(p: IconProps) {
  return <Svg {...p}><path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01" /></Svg>;
}
export function HomeIcon(p: IconProps) {
  return <Svg {...p}><path d="M3 10 12 3l9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1Z" /></Svg>;
}
export function StarIcon(p: IconProps) {
  return <Svg {...p}><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" /></Svg>;
}
export function BookIcon(p: IconProps) {
  return <Svg {...p}><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" /><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2Z" /></Svg>;
}
export function UploadIcon(p: IconProps) {
  return <Svg {...p}><path d="M12 16V4m0 0-4 4m4-4 4 4M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" /></Svg>;
}
export function GithubIcon(p: IconProps) {
  return (
    <Svg {...p}>
      <path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4" />
      <path d="M9 18c-4.51 2-5-2-7-2" />
    </Svg>
  );
}

// Category & App icons
export function CategoryIcon({ name, size = 16, strokeWidth = 1.5, className }: { name: string; size?: number; strokeWidth?: number; className?: string }) {
  const p = { size, strokeWidth, className };
  switch (name) {
    case "briefcase":
    case "office":
    case "file-text":
      return <Svg {...p}><rect x="3" y="7" width="18" height="13" rx="2" /><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 13h18" /></Svg>;
    case "table":
      return <Svg {...p}><rect x="3" y="4" width="18" height="16" rx="2" /><path d="M3 10h18M9 4v16M15 10v10" /></Svg>;
    case "gamepad":
    case "games":
    case "chess":
    case "dice":
      return <Svg {...p}><rect x="2" y="6" width="20" height="12" rx="4" /><path d="M6 12h4M8 10v4M15 11h.01M18 13h.01" /></Svg>;
    case "wrench":
    case "tools":
    case "type":
      return <Svg {...p}><path d="M14.7 6.3a4 4 0 0 0-5.4 5.4l-5.6 5.6a1.5 1.5 0 0 0 2.1 2.1l5.6-5.6a4 4 0 0 0 5.4-5.4l-2.2 2.2-2.1-2.1 2.2-2.2Z" /></Svg>;
    case "clock":
      return <Svg {...p}><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></Svg>;
    case "finance":
    case "landmark":
    case "trending-up":
      return <Svg {...p}><path d="M3 17 9 11l4 4 8-8" /><path d="M15 7h6v6" /></Svg>;
    case "code":
    case "dev":
    case "braces":
    case "git-branch":
      return <Svg {...p}><path d="m8 6-6 6 6 6M16 6l6 6-6 6M13.5 4l-3 16" /></Svg>;
    case "sparkles":
    case "ai":
    case "cpu":
      return <Svg {...p}><path d="M12 3 13.8 8.2 19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z" /><path d="M19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8L19 16Z" /></Svg>;
    case "chart":
    case "data":
    case "database":
    case "bar-chart":
      return <Svg {...p}><path d="M4 20V10M10 20V4M16 20v-7M22 20H2" /></Svg>;
    case "shield":
    case "security":
    case "shield-check":
    case "network":
      return <Svg {...p}><path d="M12 3 4 6v6c0 5 3.4 8.2 8 9 4.6-.8 8-4 8-9V6l-8-3Z" /><path d="m9 12 2 2 4-4" /></Svg>;
    case "media":
      return <Svg {...p}><rect x="3" y="4" width="18" height="16" rx="2" /><circle cx="9" cy="10" r="2" /><path d="m21 16-5-5-4 4-2-2-5 5" /></Svg>;
    case "education":
      return <Svg {...p}><path d="M22 10 12 5 2 10l10 5 10-5Z" /><path d="M6 12v5c0 1.7 2.7 3 6 3s6-1.3 6-3v-5" /></Svg>;
    default:
      return <GridIcon {...p} />;
  }
}

export function AppIcon({
  icon,
  iconSvg,
  size = 18,
  strokeWidth = 1.5,
  className,
}: {
  icon: string;
  iconSvg?: string;
  size?: number;
  strokeWidth?: number;
  className?: string;
}) {
  if (iconSvg) {
    const withXmlns = /\bxmlns=/.test(iconSvg)
      ? iconSvg
      : iconSvg.replace(/^<svg\b/i, '<svg xmlns="http://www.w3.org/2000/svg"');
    const src = `data:image/svg+xml;utf8,${encodeURIComponent(withXmlns)}`;
    return <img src={src} alt="" width={size} height={size} aria-hidden="true" className={className} />;
  }
  return <CategoryIcon name={icon} size={size} strokeWidth={strokeWidth} className={className} />;
}
