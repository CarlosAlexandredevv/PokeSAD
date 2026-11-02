"use client";

import {
  createContext,
  useCallback,
  useContext,
  useLayoutEffect,
  useState,
} from "react";
import {
  ACCESSIBILITY_KEY,
  DEFAULT_ACCESSIBILITY,
  parseAccessibility,
  type AccessibilityPreferences,
} from "@/lib/accessibility";

type AccessibilityContextValue = AccessibilityPreferences & {
  motionReduced: boolean;
  isCustomized: boolean;
  update: (patch: Partial<AccessibilityPreferences>) => void;
  reset: () => void;
};

const AccessibilityContext = createContext<AccessibilityContextValue | null>(null);

function persistPreferences(next: AccessibilityPreferences) {
  if (typeof document === "undefined") return;
  const raw = JSON.stringify(next);
  try {
    localStorage.setItem(ACCESSIBILITY_KEY, raw);
  } catch {
    /* localStorage indisponível */
  }
  document.cookie = `${ACCESSIBILITY_KEY}=${encodeURIComponent(
    raw,
  )}; Path=/; Max-Age=${60 * 60 * 24 * 365}; SameSite=Lax`;
}

function apply(preferences: AccessibilityPreferences, systemReduced: boolean) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  root.dataset.reduceMotion = String(preferences.reduceMotion || systemReduced);
  root.style.fontSize = `${preferences.textScale}%`;
  if (preferences.highContrast) {
    root.classList.add("high-contrast");
    root.dataset.highContrast = "true";
  } else {
    root.classList.remove("high-contrast");
    delete root.dataset.highContrast;
  }
}

export function AccessibilityProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [preferences, setPreferences] = useState(DEFAULT_ACCESSIBILITY);
  const [systemReduced, setSystemReduced] = useState(false);

  useLayoutEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const load = () => {
      let raw: string | null = null;
      try {
        const m = document.cookie.match(
          new RegExp(`(?:^|; )${ACCESSIBILITY_KEY}=([^;]*)`),
        );
        raw = m
          ? decodeURIComponent(m[1])
          : localStorage.getItem(ACCESSIBILITY_KEY);
      } catch {
        /* storage indisponível */
      }
      const next = parseAccessibility(raw);
      apply(next, media.matches);
      queueMicrotask(() => {
        setPreferences(next);
        setSystemReduced(media.matches);
      });
    };

    const onStorage = (event: StorageEvent) => {
      if (event.key === ACCESSIBILITY_KEY || event.key === null) load();
    };

    load();
    media.addEventListener("change", load);
    window.addEventListener("storage", onStorage);
    return () => {
      media.removeEventListener("change", load);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  const update = useCallback(
    (patch: Partial<AccessibilityPreferences>) => {
      setPreferences((current) => {
        const next = parseAccessibility(
          JSON.stringify({ ...current, ...patch }),
        );
        apply(next, systemReduced);
        persistPreferences(next);
        return next;
      });
    },
    [systemReduced],
  );

  const reset = useCallback(() => {
    const next = { ...DEFAULT_ACCESSIBILITY };
    setPreferences(next);
    apply(next, systemReduced);
    persistPreferences(next);
  }, [systemReduced]);

  const isCustomized =
    preferences.highContrast ||
    preferences.reduceMotion ||
    preferences.textScale !== 100;

  return (
    <AccessibilityContext.Provider
      value={{
        ...preferences,
        motionReduced: preferences.reduceMotion || systemReduced,
        isCustomized,
        update,
        reset,
      }}
    >
      {children}
    </AccessibilityContext.Provider>
  );
}

export function useAccessibility() {
  const context = useContext(AccessibilityContext);
  if (!context) {
    throw new Error("useAccessibility precisa de AccessibilityProvider");
  }
  return context;
}
