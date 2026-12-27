"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/session";

export type CompanyFormState = { error?: string; saved?: boolean };

const schema = z.object({
  name: z.string().trim().min(2, "Podaj nazwę firmy (min. 2 znaki).").max(80),
  city: z.string().trim().max(60),
});

export async function saveCompany(_prev: CompanyFormState, fd: FormData): Promise<CompanyFormState> {
  const parsed = schema.safeParse({ name: fd.get("name") ?? "", city: fd.get("city") ?? "" });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Sprawdź dane." };
  const { supabase } = await requireUser();
  const { error } = await supabase.rpc("update_company", { p_name: parsed.data.name, p_city: parsed.data.city });
  if (error) {
    console.error("[saveCompany] Supabase error:", error);
    return { error: "Nie udało się zapisać. Spróbuj ponownie." };
  }
  refresh();
  return { saved: true };
}
