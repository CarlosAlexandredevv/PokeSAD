"use client";

import { useSyncExternalStore } from "react";
import {
  JOURNEY_NONE,
  JOURNEY_STORAGE_KEY,
  parseJourney,
  serializeJourney,
  type JourneySelection,
} from "./journey.ts";

const JOURNEY_EVENT = "pokesad-journey";

let cacheRaw: string | null | undefined;
let cache: JourneySelection = JOURNEY_NONE;

function readJourney(): JourneySelection {
  const raw = window.localStorage.getItem(JOURNEY_STORAGE_KEY);
  if (raw === cacheRaw && cacheRaw !== undefined) return cache;
  cacheRaw = raw;
  cache = parseJourney(raw);
  return cache;
}

function subscribeJourney(onStoreChange: () => void) {
  const refresh = () => {
    cacheRaw = undefined;
    onStoreChange();
  };
  window.addEventListener(JOURNEY_EVENT, refresh);
  window.addEventListener("storage", refresh);
  return () => {
    window.removeEventListener(JOURNEY_EVENT, refresh);
    window.removeEventListener("storage", refresh);
  };
}

export function writeJourney(next: JourneySelection) {
  const raw = serializeJourney(next);
  window.localStorage.setItem(JOURNEY_STORAGE_KEY, raw);
  cacheRaw = raw;
  cache = next;
  window.dispatchEvent(new Event(JOURNEY_EVENT));
}

export function useJourney(): JourneySelection {
  return useSyncExternalStore(subscribeJourney, readJourney, () => JOURNEY_NONE);
}
