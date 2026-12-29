export type Theme = "light" | "dark";

const KEY = "briefkit-motyw";
const CHANNEL = "briefkit-theme-change";
const BAR = { light: "#f7f5fe", dark: "#130c23" };

/**
 * Wybór użytkownika, a gdy go nie ma, ustawienie systemu.
 * Uruchamia się w <head> przed pierwszym malowaniem, żeby ciemna strona nie błyskała na biało.
 */
export const THEME_SCRIPT = `(function(){var t;try{t=localStorage.getItem("${KEY}")}catch(e){}
if(t!=="light"&&t!=="dark")t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";
document.documentElement.setAttribute("data-theme",t);
var m=document.querySelector('meta[name="theme-color"]');if(m)m.content=t==="dark"?"${BAR.dark}":"${BAR.light}"})()`;

const systemDark = () => window.matchMedia("(prefers-color-scheme: dark)");

function saved(): Theme | null {
  try {
    const t = localStorage.getItem(KEY);
    return t === "light" || t === "dark" ? t : null;
  } catch {
    return null; // np. zablokowane dane witryn
  }
}

export const getTheme = (): Theme => saved() ?? (systemDark().matches ? "dark" : "light");

export function applyTheme(theme: Theme = getTheme()) {
  document.documentElement.setAttribute("data-theme", theme);
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", BAR[theme]);
}

export function setTheme(theme: Theme) {
  try {
    localStorage.setItem(KEY, theme);
  } catch {
    // Bez zapisu motyw działa do odświeżenia strony.
  }
  applyTheme(theme);
  window.dispatchEvent(new Event(CHANNEL));
}

/** Zmiana w tej karcie, w innej karcie albo w ustawieniach systemu. */
export function onThemeChange(callback: () => void) {
  const system = systemDark();
  window.addEventListener(CHANNEL, callback);
  window.addEventListener("storage", callback);
  system.addEventListener("change", callback);
  return () => {
    window.removeEventListener(CHANNEL, callback);
    window.removeEventListener("storage", callback);
    system.removeEventListener("change", callback);
  };
}
