import type { ReactNode } from "react";

export interface QuickStartStep {
  title: string;
  detail: string;
}

/**
 * Shared first-use empty card mirroring kstack/ui/src/components/QuickStartEmpty.tsx.
 */
export function QuickStartEmpty({
  icon,
  title,
  description,
  steps,
  actions,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  steps?: QuickStartStep[];
  actions?: ReactNode;
}) {
  return (
    <div className="flex w-full flex-col items-center rounded-xl border border-border-subtle bg-surface-base px-6 py-10 text-center">
      <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-border bg-surface-floating text-fg-default shadow-raised">
        {icon}
      </div>
      <h3 className="mt-3.5 mb-0 text-sm font-semibold text-fg-default">{title}</h3>
      <p className="mt-1 mb-0 max-w-lg text-xs leading-5 text-fg-muted">{description}</p>
      {steps && steps.length > 0 && (
        <ol className="mt-5 grid w-full max-w-3xl list-none grid-cols-1 gap-2.5 p-0 text-left sm:grid-cols-3">
          {steps.map((step, idx) => (
            <li
              key={step.title}
              className="flex flex-col gap-1.5 rounded-lg border border-border-subtle bg-surface-floating p-3.5 shadow-raised"
            >
              <div className="flex items-center gap-2 text-xs font-semibold text-fg-default">
                <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-surface-raised font-mono text-[11px] text-fg-muted">
                  {idx + 1}
                </span>
                <span className="truncate">{step.title}</span>
              </div>
              <p className="m-0 text-xs leading-relaxed text-fg-subtle">{step.detail}</p>
            </li>
          ))}
        </ol>
      )}
      {actions && <div className="mt-5 flex flex-wrap items-center justify-center gap-2">{actions}</div>}
    </div>
  );
}
