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
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card/95 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-2 shadow-2xl backdrop-blur-md lg:hidden"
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
              className={`relative flex min-h-[52px] cursor-pointer flex-col items-center justify-center gap-1 rounded-xl px-1 py-1 text-[0.6875rem] font-medium transition-all ${
                isActive
                  ? "bg-primary/10 text-primary font-semibold"
                  : "text-muted-foreground hover:bg-muted/50 hover:text-foreground"
              }`}
            >
              <div className="relative">
                <Icon className={`size-5 ${isActive ? "text-primary" : "text-muted-foreground"}`} aria-hidden="true" />
                {tab.badge && (
                  <span
                    className={`absolute -top-1.5 -right-3 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[0.5625rem] font-bold tabular-nums ${
                      isActive
                        ? "bg-primary text-primary-foreground"
                        : "bg-muted text-foreground border border-border"
                    }`}
                  >
                    {tab.badge}
                  </span>
                )}
              </div>
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
