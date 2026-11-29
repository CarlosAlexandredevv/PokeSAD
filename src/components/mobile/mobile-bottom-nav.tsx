"use client";

import { Users, Sparkles, Swords, Archive, SlidersHorizontal } from "lucide-react";

export type MobileTab = "team" | "analysis" | "battle" | "box" | "settings";

export type MobileBottomNavProps = {
  currentTab: MobileTab;
  onSelectTab: (tab: MobileTab) => void;
  teamCount: number;
  boxCount: number;
};

export function MobileBottomNav({
  currentTab,
  onSelectTab,
  teamCount,
  boxCount,
}: MobileBottomNavProps) {
  const tabs = [
    {
      id: "team" as const,
      label: "Time",
      icon: Users,
      badge: teamCount > 0 ? `${teamCount}/6` : undefined,
    },
    {
      id: "analysis" as const,
      label: "Análise",
      icon: Sparkles,
      badge: undefined,
    },
    {
      id: "battle" as const,
      label: "PVP",
      icon: Swords,
      badge: "⚔️",
    },
    {
      id: "box" as const,
      label: "Box",
      icon: Archive,
      badge: boxCount > 0 ? String(boxCount) : undefined,
    },
    {
      id: "settings" as const,
      label: "Ajustes",
      icon: SlidersHorizontal,
      badge: undefined,
    },
  ];

  return (
    <nav
      aria-label="Navegação principal mobile"
      className="relative z-40 shrink-0 border-t-4 border-v3-ink bg-v3-night-2 pb-[max(6px,env(safe-area-inset-bottom))] pt-[6px] lg:hidden"
    >
      <div className="grid grid-cols-5 gap-1 px-1">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = currentTab === tab.id;

          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSelectTab(tab.id)}
              aria-current={isActive ? "page" : undefined}
              aria-label={tab.badge ? `${tab.label}, ${tab.badge}` : tab.label}
              className={`relative flex min-h-11 min-w-0 cursor-pointer flex-col items-center justify-center gap-[3px] overflow-visible rounded-none border-2 px-1 py-1 transition-colors ${
                isActive
                  ? "border-v3-ink bg-v3-gold text-v3-ink"
                  : "border-transparent bg-transparent text-v3-cream/85 hover:bg-v3-night hover:text-v3-cream"
              }`}
            >
              <span className="relative inline-flex">
                <Icon className="size-[18px] shrink-0" aria-hidden="true" />
                {tab.badge ? (
                  <span
                    className={`v3-font-mono absolute -top-1.5 -right-1.5 z-10 inline-flex min-h-4 translate-x-1/2 items-center justify-center border border-v3-ink px-0.5 text-[9px] leading-none font-bold tabular-nums ${
                      isActive
                        ? "bg-v3-ink text-v3-cream"
                        : "bg-v3-blue text-white"
                    }`}
                  >
                    {tab.badge}
                  </span>
                ) : null}
              </span>
              <span className="v3-font-pixel max-w-full truncate text-[11px] leading-tight font-bold uppercase">
                {tab.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
