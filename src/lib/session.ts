import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import { createClient } from "./supabase/server";

/** Zalogowany użytkownik albo przekierowanie na logowanie. Jedno zapytanie na żądanie. */
export const requireUser = cache(async () => {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  return { supabase, user };
});

/** Użytkownik z założonym profilem albo przekierowanie na wybór linku. */
export const requireProfile = cache(async () => {
  const { supabase, user } = await requireUser();
  const { data: profile } = await supabase
    .from("profiles")
    .select("handle, display_name, avatar_url, is_public, contact_email")
    .eq("id", user.id)
    .maybeSingle();
  if (!profile) redirect("/app/start");
  return { supabase, user, profile };
});
