"use client";

import { Users, Sparkles, Archive, SlidersHorizontal } from "lucide-react";

export type MobileTab = "team" | "analysis" | "box" | "settings";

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
      label: "Analisar",
      icon: Sparkles,
      badge: undefined,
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
      className="fixed inset-x-0 bottom-0 z-40 border-t-4 border-v3-ink bg-v3-night-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-1.5 lg:hidden"
    >
      <div className="grid grid-cols-4 gap-1 px-2">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = currentTab === tab.id;

          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSelectTab(tab.id)}
              aria-current={isActive ? "page" : undefined}
              className={`relative flex min-h-[52px] cursor-pointer flex-col items-center justify-center gap-1 rounded-none border-2 px-1 py-1 transition-colors ${
                isActive
                  ? "border-v3-ink bg-v3-gold text-v3-ink"
                  : "border-transparent bg-transparent text-v3-cream/85 hover:bg-v3-night hover:text-v3-cream"
              }`}
            >
              <div className="relative">
                <Icon className="size-5" aria-hidden="true" />
                {tab.badge && (
                  <span
                    className={`v3-font-mono absolute -top-1.5 -right-3.5 flex h-4 min-w-4 items-center justify-center rounded-none border border-v3-ink px-1 text-[0.75rem] leading-none font-bold tabular-nums ${
                      isActive
                        ? "bg-v3-ink text-v3-cream"
                        : "bg-v3-blue text-white"
                    }`}
                  >
                    {tab.badge}
                  </span>
                )}
              </div>
              <span className="v3-font-pixel text-[0.75rem] leading-none font-bold uppercase tracking-[0.04em]">
                {tab.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
