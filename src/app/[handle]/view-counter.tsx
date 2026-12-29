"use client";

import { useEffect } from "react";
import { createClient } from "@/lib/supabase/client";

/**
 * Liczy wejście z przeglądarki, a nie z serwera, żeby nie liczyć botów,
 * które tylko pobierają podgląd linku (Instagram, WhatsApp, Messenger).
 */
export function ViewCounter({ kitId }: { kitId: string }) {
  useEffect(() => {
    const key = `briefkit-view-${kitId}`;
    try {
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, "1");
    } catch {
      // Zablokowane sessionStorage: liczymy wejście mimo to.
    }
    void createClient()
      .rpc("increment_view", { p_kit_id: kitId })
      .then(() => {});
  }, [kitId]);

  return null;
}
