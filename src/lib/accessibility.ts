export const ACCESSIBILITY_KEY = "pokesad-accessibility";

export type AccessibilityPreferences = {
  highContrast: boolean;
  reduceMotion: boolean;
  textScale: number;
};

export const DEFAULT_ACCESSIBILITY: AccessibilityPreferences = {
  highContrast: false,
  reduceMotion: false,
  textScale: 100,
};

export function parseAccessibility(raw: string | null): AccessibilityPreferences {
  try {
    const value = JSON.parse(raw ?? "null");
    return {
      highContrast: value?.highContrast === true,
      reduceMotion: value?.reduceMotion === true,
      textScale:
        typeof value?.textScale === "number" && Number.isFinite(value.textScale)
          ? Math.min(200, Math.max(100, Math.round(value.textScale / 25) * 25))
          : 100,
    };
  } catch {
    return { ...DEFAULT_ACCESSIBILITY };
  }
}

export function staticPokemonSprite(src: string): string {
  return src.replace(/\/other\/showdown\/(\d+)\.gif(\?.*)?$/, "/$1.png$2");
}

/**
 * Aplicar antes da primeira pintura no <head> evita flashes visuais de tamanho de texto,
 * movimento ou cores.
 */
export const ACCESSIBILITY_INIT_SCRIPT = `(function(){try{var r=document.documentElement;try{r.dataset.toolbarCollapsed=String(localStorage.getItem("pokesad-accessibility-collapsed")==="1")}catch(e){}var p={};try{var m=document.cookie.match(/(?:^|; )${ACCESSIBILITY_KEY}=([^;]*)/);var raw=m?decodeURIComponent(m[1]):localStorage.getItem("${ACCESSIBILITY_KEY}");p=JSON.parse(raw)||{}}catch(e){}var s=typeof p.textScale==="number"&&isFinite(p.textScale)?Math.min(200,Math.max(100,Math.round(p.textScale/25)*25)):100;r.style.fontSize=s+"%";r.dataset.reduceMotion=String(p.reduceMotion===true||matchMedia("(prefers-reduced-motion: reduce)").matches);if(p.highContrast===true){r.classList.add("high-contrast");r.dataset.highContrast="true"}else{r.classList.remove("high-contrast");delete r.dataset.highContrast}}catch(e){}})();`;
