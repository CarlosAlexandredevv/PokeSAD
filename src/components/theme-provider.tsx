"use client";

import React, { createContext, useContext, useEffect, useLayoutEffect, useState, useTransition } from "react";
import { authClient } from "@/lib/auth-client";
import { saveUserTheme, getUserTheme } from "@/actions/user/theme";
import {
  persistThemeCookie,
  readBrowserTheme,
  type Theme,
} from "@/lib/theme";

export type { Theme };

type ThemeContextValue = {
  theme: Theme;
  toggleTheme: () => void;
  setTheme: (theme: Theme) => void;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);

function applyThemeClass(theme: Theme) {
  if (typeof document === "undefined") return;
  document.documentElement.classList.toggle("dark", theme === "dark");
}

export function ThemeProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  // O servidor não conhece o cookie (o layout fica estático). O estado começa
  // em "dark", igual à classe do HTML, para a hidratação bater. O cookie é
  // aplicado no useLayoutEffect, antes da pintura.
  const [theme, setThemeState] = useState<Theme>("dark");
  const { data: session } = authClient.useSession();
  const [, startTransition] = useTransition();

  useLayoutEffect(() => {
    const stored = readBrowserTheme();
    if (!stored) return;
    applyThemeClass(stored);
    persistThemeCookie(stored);
    queueMicrotask(() => {
      setThemeState((current) => (current === stored ? current : stored));
    });
  }, []);

  // Com sessão, a preferência do banco vence — só troca a tela se for diferente
  // do que o cookie já pintou.
  useEffect(() => {
    if (!session?.user?.id) return;
    let cancelled = false;
    void (async () => {
      const dbTheme = await getUserTheme();
      if (cancelled || (dbTheme !== "light" && dbTheme !== "dark")) return;
      setThemeState((current) => (current === dbTheme ? current : dbTheme));
      applyThemeClass(dbTheme);
      persistThemeCookie(dbTheme);
    })();
    return () => {
      cancelled = true;
    };
  }, [session?.user?.id]);

  const setTheme = (nextTheme: Theme) => {
    setThemeState(nextTheme);
    applyThemeClass(nextTheme);
    persistThemeCookie(nextTheme);

    if (session?.user?.id) {
      startTransition(async () => {
        await saveUserTheme(nextTheme);
      });
    }
  };

  const toggleTheme = () => {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
  };

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error("useTheme deve ser usado dentro de um ThemeProvider");
  }
  return ctx;
}
