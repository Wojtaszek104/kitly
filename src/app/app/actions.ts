"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireUser } from "@/lib/session";
import { createClient } from "@/lib/supabase/server";
import { isTemplate } from "@/lib/templates";

export type PublishState = { error?: string };

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}

export async function setPublished(_prev: PublishState, formData: FormData): Promise<PublishState> {
  const publish = formData.get("publish") === "1";
  const { supabase, user } = await requireUser();

  const patch: { is_public: boolean; contact_email?: string } = { is_public: publish };

  if (publish) {
    const email = z.email().safeParse(String(formData.get("contactEmail") ?? "").trim());
    if (!email.success) return { error: "Podaj poprawny e-mail dla marek." };
    patch.contact_email = email.data;

    const [accounts, offers] = await Promise.all([
      supabase.from("social_accounts").select("id", { count: "exact", head: true }).eq("profile_id", user.id),
      supabase.from("offers").select("id", { count: "exact", head: true }).eq("profile_id", user.id),
    ]);
    if (!accounts.count) return { error: "Najpierw dodaj przynajmniej jedną platformę (krok 2)." };
    if (!offers.count) return { error: "Najpierw dodaj przynajmniej jeden pakiet (krok 3)." };
  }

  const { error } = await supabase.from("profiles").update(patch).eq("id", user.id);
  if (error) {
    console.error("[setPublished] Supabase error:", error);
    return { error: "Nie udało się zapisać. Spróbuj ponownie." };
  }
  redirect(publish ? "/app/profil?opublikowano=1" : "/app/profil");
}

export async function setTemplate(template: string): Promise<{ error?: string }> {
  if (!isTemplate(template)) return { error: "Nie ma takiego szablonu." };
  const { supabase, user } = await requireUser();
  const { error } = await supabase
    .from("media_kits")
    .update({ template })
    .eq("profile_id", user.id)
    .eq("is_default", true);
  if (error) {
    console.error("[setTemplate] Supabase error:", error);
    return { error: "Nie udało się zmienić szablonu. Spróbuj ponownie." };
  }
  refresh();
  return {};
}

// RLS pilnuje, że oba działania dotyczą tylko własnych wiadomości.
export async function markMessageRead(id: string) {
  const { supabase } = await requireUser();
  const { error } = await supabase
    .from("messages")
    .update({ read_at: new Date().toISOString() })
    .eq("id", id)
    .is("read_at", null);
  if (error) console.error("[markMessageRead] Supabase error:", error);
  refresh();
}

export async function deleteMessage(id: string) {
  const { supabase } = await requireUser();
  const { error } = await supabase.from("messages").delete().eq("id", id);
  if (error) throw new Error("Nie udało się usunąć wiadomości.");
  refresh();
}
