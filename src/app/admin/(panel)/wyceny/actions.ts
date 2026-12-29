"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { requireStaff } from "@/lib/session";

const schema = z.object({ id: z.guid(), do: z.enum(["answered", "waiting", "delete"]) });

/** Dostęp sprawdza baza: osoba spoza obsługi nie zmieni ani jednego wiersza. */
export async function handleQuote(fd: FormData) {
  const parsed = schema.safeParse({ id: fd.get("id"), do: fd.get("do") });
  if (!parsed.success) return;
  const { supabase } = await requireStaff();
  const table = supabase.from("quote_requests");
  const { error } = await (
    parsed.data.do === "delete"
      ? table.delete()
      : table.update({ answered_at: parsed.data.do === "answered" ? new Date().toISOString() : null })
  ).eq("id", parsed.data.id);
  if (error) {
    console.error("[handleQuote] Supabase error:", error);
    throw new Error("Nie udało się zapisać zmiany.");
  }
  refresh();
}
