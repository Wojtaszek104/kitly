"use client";

import { useEffect } from "react";
import { parseLayout, type Layout } from "@/lib/builder/schema";

const keyOf = (handle: string) => `briefkit-szkic-${handle}`;

/** Niezapisana praca zostaje w przeglądarce, żeby nie zginęła po odświeżeniu albo braku Premium. */
export function readDraft(handle: string): Layout | null {
  try {
    return parseLayout(JSON.parse(localStorage.getItem(keyOf(handle)) ?? "null"));
  } catch {
    return null;
  }
}

export function clearDraft(handle: string) {
  try {
    localStorage.removeItem(keyOf(handle));
  } catch {
    // Brak dostępu do pamięci przeglądarki: nie ma też czego usuwać.
  }
}

export function useDraftSaving(handle: string, layout: Layout, dirty: boolean) {
  useEffect(() => {
    if (!dirty) return;
    const timer = setTimeout(() => {
      try {
        localStorage.setItem(keyOf(handle), JSON.stringify(layout));
      } catch {
        // Pełna albo zablokowana pamięć: zostaje ostrzeżenie przy zamykaniu karty.
      }
    }, 400);
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("beforeunload", warn);
    };
  }, [handle, layout, dirty]);
}
