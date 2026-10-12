"use client";

import React, { createContext, useContext, useEffect, useState, useTransition } from "react";
import { authClient } from "@/lib/auth-client";
import { saveUserTheme, getUserTheme } from "@/actions/user/theme";

export type Theme = "light" | "dark";

type ThemeContextValue = {
  theme: Theme;
  toggleTheme: () => void;
  setTheme: (theme: Theme) => void;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);

export const THEME_COOKIE = "pokesad-theme";

function applyThemeToDom(theme: Theme) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  if (theme === "dark") {
    root.classList.add("dark");
  } else {
    root.classList.remove("dark");
  }
  document.cookie = `${THEME_COOKIE}=${theme}; Path=/; Max-Age=31536000; SameSite=Lax`;
  try {
    localStorage.setItem(THEME_COOKIE, theme);
  } catch {
    // Ignore localStorage errors
  }
}

export function ThemeProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [theme, setThemeState] = useState<Theme>(() => {
    if (typeof document === "undefined") return "dark";
    try {
      const match = document.cookie.match(new RegExp(`(?:^|; )${THEME_COOKIE}=([^;]*)`));
      const saved = match ? match[1] : localStorage.getItem(THEME_COOKIE);
      if (saved === "light" || saved === "dark") {
        return saved as Theme;
      }
    } catch {
      // Ignore
    }
    return "dark";
  });
  const { data: session } = authClient.useSession();
  const [, startTransition] = useTransition();

  // Synchronize DOM class with active theme
  useEffect(() => {
    applyThemeToDom(theme);
  }, [theme]);

  // When user is authenticated, check their persisted preference in database
  useEffect(() => {
    if (session?.user?.id) {
      void (async () => {
        const dbTheme = await getUserTheme();
        if (dbTheme && (dbTheme === "light" || dbTheme === "dark")) {
          setThemeState(dbTheme);
          applyThemeToDom(dbTheme);
        }
      })();
    }
  }, [session?.user?.id]);

  const setTheme = (nextTheme: Theme) => {
    setThemeState(nextTheme);
    applyThemeToDom(nextTheme);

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
