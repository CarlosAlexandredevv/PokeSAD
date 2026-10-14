export type Theme = "light" | "dark";

export const THEME_COOKIE = "pokesad-theme";

export const THEME_MAX_AGE = 60 * 60 * 24 * 365;

export const THEME_COOKIE_OPTIONS = {
  path: "/",
  maxAge: THEME_MAX_AGE,
  sameSite: "lax",
} as const;

export function parseTheme(value: string | null | undefined): Theme | null {
  if (value === "light" || value === "dark") return value;
  return null;
}

/**
 * Roda no `<head>` antes da primeira pintura. O layout não lê o cookie no
 * servidor: com `cacheComponents`, `cookies()` no layout raiz bloqueia a
 * pré-renderização de tudo que está abaixo.
 */
export const THEME_INIT_SCRIPT = `(function(){try{var k="${THEME_COOKIE}";var m=document.cookie.match(/(?:^|; )${THEME_COOKIE}=([^;]*)/);var t=m?decodeURIComponent(m[1]):null;if(t!=="light"&&t!=="dark"){try{t=localStorage.getItem(k)}catch(e){}}var r=document.documentElement;if(t==="light")r.classList.remove("dark");else if(t==="dark")r.classList.add("dark")}catch(e){}})();`;

export function persistThemeCookie(theme: Theme) {
  if (typeof document === "undefined") return;
  document.cookie = `${THEME_COOKIE}=${theme}; Path=/; Max-Age=${THEME_MAX_AGE}; SameSite=Lax`;
  try {
    localStorage.setItem(THEME_COOKIE, theme);
  } catch {
    // localStorage indisponível (modo privado, política do navegador)
  }
}

export function readBrowserTheme(): Theme | null {
  if (typeof document === "undefined") return null;
  const match = document.cookie.match(new RegExp(`(?:^|; )${THEME_COOKIE}=([^;]*)`));
  const fromCookie = parseTheme(match?.[1] ? decodeURIComponent(match[1]) : null);
  if (fromCookie) return fromCookie;
  try {
    return parseTheme(localStorage.getItem(THEME_COOKIE));
  } catch {
    return null;
  }
}
