import { Fragment, useState, type ButtonHTMLAttributes, type ReactNode } from "react";
import { CheckIcon, ChevronRightIcon, CopyIcon } from "./Icons";

export type ButtonVariant = "primary" | "secondary" | "tertiary" | "ghost";
export type ButtonSize = "xs" | "sm" | "md";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  iconOnly?: boolean;
}

const sizeClasses: Record<ButtonSize, string> = {
  xs: "h-6 px-2 text-xs gap-1 rounded-[6px]",
  sm: "h-7 px-2.5 text-xs gap-1.5 rounded-[6px]",
  md: "h-8 px-3 text-sm gap-1.5 rounded-[6px]",
};

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    "bg-primary-action text-fg-on-primary-action hover:bg-primary-action-hover active:bg-primary-action-active border border-transparent",
  secondary:
    "bg-secondary-action text-fg-default hover:bg-secondary-action-hover border border-transparent",
  tertiary:
    "bg-surface-floating text-fg-default hover:bg-hover border border-border",
  ghost:
    "bg-transparent text-fg-muted hover:bg-hover hover:text-fg-default border border-transparent",
};

export function Button({
  variant = "tertiary",
  size = "sm",
  iconOnly = false,
  className = "",
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={[
        "inline-flex shrink-0 cursor-pointer items-center justify-center whitespace-nowrap font-medium transition-colors duration-100 disabled:pointer-events-none disabled:opacity-50",
        sizeClasses[size],
        iconOnly ? "aspect-square px-0" : "",
        variantClasses[variant],
        className,
      ].join(" ")}
      {...props}
    />
  );
}

const CATEGORICAL_COLORS: Record<string, { bg: string; dot: string }> = {
  gray: { bg: "var(--muted)", dot: "#737373" },
  blue: { bg: "color-mix(in oklab, #3B82F6 14%, transparent)", dot: "#3B82F6" },
  violet: { bg: "color-mix(in oklab, #8B5CF6 14%, transparent)", dot: "#8B5CF6" },
  cyan: { bg: "color-mix(in oklab, #06B6D4 14%, transparent)", dot: "#06B6D4" },
  emerald: { bg: "color-mix(in oklab, #10B981 14%, transparent)", dot: "#10B981" },
  indigo: { bg: "color-mix(in oklab, #6366F1 14%, transparent)", dot: "#6366F1" },
  amber: { bg: "color-mix(in oklab, #F59E0B 16%, transparent)", dot: "#F59E0B" },
  teal: { bg: "color-mix(in oklab, #14B8A6 14%, transparent)", dot: "#14B8A6" },
  rose: { bg: "color-mix(in oklab, #F43F5E 14%, transparent)", dot: "#F43F5E" },
  orange: { bg: "color-mix(in oklab, #F97316 15%, transparent)", dot: "#F97316" },
};

const STATUS_STYLES: Record<"success" | "warning" | "danger" | "neutral", { fg: string; bg: string; border: string; dot: string }> = {
  success: { fg: "var(--fg-success)", bg: "var(--success-surface)", border: "color-mix(in oklab, var(--success-border) 28%, transparent)", dot: "var(--success-strong)" },
  warning: { fg: "var(--fg-warning)", bg: "var(--warning-surface)", border: "color-mix(in oklab, var(--warning-border) 28%, transparent)", dot: "var(--warning-strong)" },
  danger: { fg: "var(--fg-danger)", bg: "var(--danger-surface)", border: "color-mix(in oklab, var(--danger-border) 28%, transparent)", dot: "var(--danger-strong)" },
  neutral: { fg: "var(--fg-subtle)", bg: "var(--muted)", border: "var(--border)", dot: "var(--fg-subtle)" },
};

export function Badge({
  children,
  color = "gray",
  status,
  variant = "solid",
  className = "",
}: {
  children: ReactNode;
  color?: string;
  status?: "success" | "warning" | "danger" | "neutral";
  variant?: "solid" | "dot";
  className?: string;
}) {
  const cat = CATEGORICAL_COLORS[color] ?? CATEGORICAL_COLORS.gray;
  const st = status ? STATUS_STYLES[status] : null;

  const style =
    variant === "dot"
      ? {
          color: "var(--fg-default)",
          borderColor: st ? st.border : "var(--border)",
          backgroundColor: "transparent",
        }
      : st
        ? { color: st.fg, backgroundColor: st.bg, borderColor: st.border }
        : { color: "var(--fg-default)", backgroundColor: cat.bg, borderColor: "transparent" };

  return (
    <span
      className={`inline-flex h-5 max-w-full items-center gap-1.5 rounded-lg border px-2 text-xs font-medium whitespace-nowrap ${className}`}
      style={style}
    >
      {variant === "dot" && (
        <span
          aria-hidden="true"
          className="h-1.5 w-1.5 shrink-0 rounded-full"
          style={{ backgroundColor: st ? st.dot : cat.dot }}
        />
      )}
      <span className="truncate">{children}</span>
    </span>
  );
}

export function MetricCard({
  label,
  value,
  meta,
  tone = "default",
}: {
  label: string;
  value: ReactNode;
  meta?: string;
  tone?: "default" | "positive";
}) {
  return (
    <div className="flex flex-col justify-between gap-1 rounded-xl border border-border-subtle bg-surface-floating px-4 py-3 shadow-raised">
      <div className="text-xs font-medium text-fg-subtle">{label}</div>
      <div className="flex items-baseline justify-between gap-2">
        <div
          className={`text-2xl font-semibold tracking-tight tabular-nums ${
            tone === "positive" ? "text-fg-success" : "text-fg-default"
          }`}
        >
          {value}
        </div>
        {meta && <span className="truncate text-xs text-fg-subtle">{meta}</span>}
      </div>
    </div>
  );
}

export function PageHeader({
  title,
  description,
  extra,
  toolbar,
  breadcrumbs,
}: {
  title: ReactNode;
  description?: string;
  extra?: ReactNode;
  toolbar?: ReactNode;
  breadcrumbs?: ReactNode[];
}) {
  return (
    <header className="page-header">
      {breadcrumbs && breadcrumbs.length > 0 && (
        <nav className="page-header-breadcrumb" aria-label="Breadcrumb">
          {breadcrumbs.map((node, i) => (
            <Fragment key={i}>
              {i > 0 && <ChevronRightIcon size={12} strokeWidth={1.6} className="text-fg-subtle" />}
              <span>{node}</span>
            </Fragment>
          ))}
        </nav>
      )}
      <div className="page-header-row">
        <div className="min-w-0 flex-1">
          <h1 className="page-header-title">{title}</h1>
          {description && <p className="page-header-description">{description}</p>}
        </div>
        {extra && <div className="flex flex-wrap items-center gap-2">{extra}</div>}
      </div>
      {toolbar && <div className="page-header-toolbar">{toolbar}</div>}
    </header>
  );
}

export function CodeSnippet({
  code,
  label,
  compact = false,
}: {
  code: string;
  label?: string;
  compact?: boolean;
}) {
  const [copied, setCopied] = useState(false);

  const onCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // Clipboard may be unavailable in restricted contexts.
    }
  };

  if (compact) {
    return (
      <div className="flex items-center justify-between gap-1.5 rounded-md border border-border-subtle bg-surface-base px-2.5 py-1.5 font-mono text-xs text-fg-muted">
        <span className="truncate" title={code}>{code}</span>
        <Button size="xs" variant="ghost" iconOnly aria-label="Copy" onClick={() => void onCopy()}>
          {copied ? <CheckIcon size={13} className="text-fg-success" /> : <CopyIcon size={13} />}
        </Button>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-lg border border-border-subtle bg-surface-base">
      {label && (
        <div className="flex items-center justify-between border-b border-border-subtle px-3 py-1.5 text-xs text-fg-subtle">
          <span className="font-medium">{label}</span>
          <Button size="xs" variant="ghost" onClick={() => void onCopy()}>
            {copied ? <CheckIcon size={12} className="text-fg-success" /> : <CopyIcon size={12} />}
            <span>{copied ? "Copied" : "Copy"}</span>
          </Button>
        </div>
      )}
      <pre className="kstore-code border-0 rounded-none">{code}</pre>
    </div>
  );
}
