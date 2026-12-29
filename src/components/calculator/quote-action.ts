"use server";

import { createClient } from "@/lib/supabase/server";
import { quoteRequestSchema } from "@/lib/validation";

export type QuoteRequestState = { error?: string; sent?: boolean };

export async function requestQuote(_prev: QuoteRequestState, fd: FormData): Promise<QuoteRequestState> {
  if (fd.get("website")) return { sent: true };

  const parsed = quoteRequestSchema.safeParse(
    Object.fromEntries(["name", "email", "url", "note", "estimate"].map((k) => [k, fd.get(k) ?? ""])),
  );
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Sprawdź dane." };

  const d = parsed.data;
  const supabase = await createClient();
  const { error } = await supabase.rpc("request_quote", {
    p_name: d.name,
    p_email: d.email,
    p_url: d.url,
    p_note: d.note,
    p_estimate: d.estimate,
  });
  if (!error) return { sent: true };

  if (error.message.includes("rate_limit")) return { error: "Mamy już dziś Twoje zgłoszenia. Spróbuj ponownie jutro." };
  console.error("[requestQuote] Supabase error:", error);
  return { error: "Nie udało się wysłać. Spróbuj ponownie za chwilę." };
}
