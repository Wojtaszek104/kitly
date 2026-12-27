"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { handleSchema, isReserved } from "@/lib/handle";

export type StartState = { error?: string; handle?: string; displayName?: string };

const formSchema = z.object({
  handle: handleSchema,
  displayName: z.string().trim().min(2, "Podaj imię lub nazwę (min. 2 znaki).").max(60),
});

export async function createProfile(_prev: StartState, formData: FormData): Promise<StartState> {
  const raw = {
    handle: String(formData.get("handle") ?? ""),
    displayName: String(formData.get("displayName") ?? ""),
  };

  const parsed = formSchema.safeParse(raw);
  if (!parsed.success) {
    return { ...raw, error: parsed.error.issues[0]?.message ?? "Sprawdź dane." };
  }
  const { handle, displayName } = parsed.data;
  if (isReserved(handle)) {
    return { ...raw, error: "Ten nick jest zarezerwowany. Wybierz inny." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { error } = await supabase.from("profiles").insert({
    id: user.id,
    handle,
    display_name: displayName,
    contact_email: user.email,
  });

  if (error) {
    if (error.code === "23505") {
      return { ...raw, error: "Ten nick jest już zajęty. Spróbuj innego." };
    }
    console.error("[createProfile] Supabase error:", error);
    const details = process.env.NODE_ENV === "development" ? ` (${error.code}: ${error.message})` : "";
    return { ...raw, error: `Nie udało się zapisać profilu. Spróbuj ponownie.${details}` };
  }

  redirect("/app/edytor");
}
