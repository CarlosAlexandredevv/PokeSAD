"use client";

import { useEffect, useState } from "react";

export const NO_EVOLUTION_STORAGE_KEY = "pokesad-no-evolution";
const NO_EVOLUTION_EVENT = "pokesad-no-evolution";

export function readNoEvolutionPreference(): boolean {
  if (typeof window === "undefined") return false;
  return window.localStorage.getItem(NO_EVOLUTION_STORAGE_KEY) === "on";
}

function publishNoEvolutionPreference(enabled: boolean) {
  window.localStorage.setItem(NO_EVOLUTION_STORAGE_KEY, enabled ? "on" : "off");
  window.dispatchEvent(new Event(NO_EVOLUTION_EVENT));
}

/** Preferência compartilhada entre ranking, busca e box. Começa desligada. */
export function useNoEvolutionPreference() {
  const [enabled, setEnabled] = useState(readNoEvolutionPreference);

  useEffect(() => {
    const sync = () => setEnabled(readNoEvolutionPreference());
    window.addEventListener(NO_EVOLUTION_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(NO_EVOLUTION_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  function setWithoutEvolutions(next: boolean) {
    publishNoEvolutionPreference(next);
  }

  function toggleWithoutEvolutions() {
    publishNoEvolutionPreference(!readNoEvolutionPreference());
  }

  return { withoutEvolutions: enabled, setWithoutEvolutions, toggleWithoutEvolutions };
}
