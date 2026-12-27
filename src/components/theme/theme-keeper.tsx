"use client";

import { useServerInsertedHTML } from "next/navigation";
import { useLayoutEffect, useRef } from "react";
import { applyTheme, onThemeChange, THEME_SCRIPT } from "@/lib/theme";

/** Raz w głównym układzie: wstawia skrypt motywu do HTML i pilnuje zmian z innych kart oraz z systemu. */
export function ThemeKeeper() {
  const inserted = useRef(false);
  useServerInsertedHTML(() => {
    if (inserted.current) return null;
    inserted.current = true;
    return <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />;
  });

  useLayoutEffect(() => {
    applyTheme(); // w trybie deweloperskim React czyści atrybut ustawiony przez skrypt
    return onThemeChange(() => applyTheme());
  }, []);
  return null;
}
