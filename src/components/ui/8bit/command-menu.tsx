import * as React from "react";
import { cn } from "@/lib/utils";

export interface CommandMenuItem {
  id: string;
  label: string;
  badge?: string | number;
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
  "data-tour"?: string;
}

export interface CommandMenuProps {
  title?: string;
  items: CommandMenuItem[];
  className?: string;
}

/**
 * Menu de comando retrô (fundo escuro, título dourado e cursor ▶).
 * Usado na navegação lateral da Arena e em listas de comando do Design System v3.
 */
export function CommandMenu({
  title = "MENU",
  items,
  className,
}: CommandMenuProps) {
  return (
    <nav
      aria-label={title}
      data-slot="command-menu"
      className={cn(
        "border-4 border-v3-ink bg-v3-night-2 p-3 text-v3-cream v3-bevel-night",
        className,
      )}
    >
      <p className="v3-font-pixel mb-2.5 text-[0.8125rem] font-bold tracking-[0.1em] uppercase text-v3-gold">
        {title}
      </p>
      <ul className="flex flex-col gap-1">
        {items.map((item) => (
          <li key={item.id}>
            <button
              type="button"
              disabled={item.disabled}
              data-tour={item["data-tour"]}
              data-active={item.active ? "true" : undefined}
              onClick={item.onClick}
              className={cn(
                "group flex w-full cursor-pointer items-center justify-between gap-2 px-2 py-2 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-v3-gold disabled:cursor-not-allowed disabled:opacity-50",
                item.active
                  ? "bg-v3-night text-v3-cream"
                  : "text-v3-cream/85 hover:bg-v3-night hover:text-v3-cream",
              )}
            >
              <span className="flex min-w-0 items-center gap-2">
                <span
                  aria-hidden="true"
                  className={cn(
                    "w-3 shrink-0 text-[0.75rem] leading-none",
                    item.active
                      ? "text-v3-gold"
                      : "text-transparent group-hover:text-v3-gold group-focus-visible:text-v3-gold",
                  )}
                >
                  ▶
                </span>
                <span className="v3-font-pixel truncate text-[0.9375rem] font-bold tracking-[0.06em] uppercase">
                  {item.label}
                </span>
              </span>
              {item.badge !== undefined && (
                <span className="v3-font-mono shrink-0 text-[0.8125rem] tabular-nums text-v3-cream/85">
                  {item.badge}
                </span>
              )}
            </button>
          </li>
        ))}
      </ul>
    </nav>
  );
}
