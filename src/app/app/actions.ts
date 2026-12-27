"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

export type PublishState = { error?: string };

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}

export async function setPublished(_prev: PublishState, formData: FormData): Promise<PublishState> {
  const publish = formData.get("publish") === "1";
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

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
  redirect(publish ? "/app?opublikowano=1" : "/app");
}
