"use client";

import { Moon, Sun } from "lucide-react";
import { useSyncExternalStore } from "react";
import { cx } from "@/lib/cx";
import { getTheme, onThemeChange, setTheme } from "@/lib/theme";

/**
 * Słońce: jasny wygląd, księżyc: ciemny. To, która ikona jest widoczna, wynika z CSS,
 * więc od pierwszej chwili zgadza się ze stroną.
 */
export function ThemeToggle({ label = false, className }: { label?: boolean; className?: string }) {
  const theme = useSyncExternalStore(onThemeChange, getTheme, () => "light" as const);
  const icon = "col-start-1 row-start-1 transition-[opacity,transform] duration-300 ease-(--ease-out-soft)";

  return (
    <button
      type="button"
      role="switch"
      aria-checked={theme === "dark"}
      aria-label="Ciemny wygląd"
      title={theme === "dark" ? "Włącz jasny wygląd" : "Włącz ciemny wygląd"}
      onClick={() => setTheme(getTheme() === "dark" ? "light" : "dark")}
      className={cx(
        "inline-flex h-11 shrink-0 cursor-pointer items-center gap-3 rounded-xl text-sm font-bold transition-colors duration-200 hover:bg-lilac",
        label ? "px-3" : "w-11 justify-center",
        className,
      )}
    >
      <span className="grid" aria-hidden="true">
        <Sun size={20} className={cx(icon, "dark:scale-50 dark:-rotate-90 dark:opacity-0")} />
        <Moon
          size={20}
          className={cx(icon, "scale-50 rotate-90 opacity-0 dark:scale-100 dark:rotate-0 dark:opacity-100")}
        />
      </span>
      {label && (
        <span aria-hidden="true">
          <span className="dark:hidden">Jasny wygląd</span>
          <span className="hidden dark:inline">Ciemny wygląd</span>
        </span>
      )}
    </button>
  );
}
