"use server";

import { redirect } from "next/navigation";
import { requireUser } from "@/lib/session";
import { PORTFOLIO_LIMIT } from "@/lib/options";
import { aboutSchema, offersSchema, parsePlatforms, portfolioSchema } from "@/lib/validation";

export type FormState = { error?: string };

function dbError(error: { code?: string; message: string }): FormState {
  console.error("[edytor] Supabase error:", error);
  const details = process.env.NODE_ENV === "development" ? ` (${error.code}: ${error.message})` : "";
  return { error: `Nie udało się zapisać. Spróbuj ponownie.${details}` };
}

// ---------- Krok 1: O mnie ----------

export async function saveAbout(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = aboutSchema.safeParse({
    displayName: formData.get("displayName") ?? "",
    bio: formData.get("bio") ?? "",
    city: formData.get("city") ?? "",
    region: formData.get("region") ?? "",
    categories: formData.getAll("categories"),
    avatarUrl: formData.get("avatarUrl") ?? "",
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Sprawdź dane." };

  const { supabase, user } = await requireUser();
  const d = parsed.data;

  // Avatar musi pochodzić z naszego bucketu i folderu użytkownika.
  if (d.avatarUrl && !d.avatarUrl.includes(`/storage/v1/object/public/media/${user.id}/`)) {
    return { error: "Nieprawidłowe zdjęcie profilowe." };
  }

  const { error } = await supabase
    .from("profiles")
    .update({
      display_name: d.displayName,
      bio: d.bio || null,
      city: d.city || null,
      region: d.region || null,
      categories: d.categories,
      avatar_url: d.avatarUrl || null,
    })
    .eq("id", user.id);
  if (error) return dbError(error);

  redirect("/app/edytor?krok=2");
}

// ---------- Krok 2: Platformy ----------

export async function savePlatforms(_prev: FormState, formData: FormData): Promise<FormState> {
  const { rows, error } = parsePlatforms(formData);
  if (error) return { error };

  const { supabase, user } = await requireUser();

  const del = await supabase.from("social_accounts").delete().eq("profile_id", user.id);
  if (del.error) return dbError(del.error);

  const ins = await supabase.from("social_accounts").insert(rows.map((r) => ({ ...r, profile_id: user.id })));
  if (ins.error) return dbError(ins.error);

  redirect("/app/edytor?krok=3");
}

// ---------- Krok 3: Oferta ----------

function parseItems(formData: FormData): unknown {
  try {
    return JSON.parse(String(formData.get("items") ?? "[]"));
  } catch {
    return null;
  }
}

export async function saveOffers(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = offersSchema.safeParse(parseItems(formData));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Sprawdź dane." };

  const { supabase } = await requireUser();
  const { error } = await supabase.rpc("save_offers", {
    p_items: parsed.data.map((o) => ({
      id: o.id,
      title: o.title,
      description: o.description || null,
      price_type: o.priceType,
      price_pln: o.priceType === "barter" || o.price === null ? null : Math.round(o.price),
    })),
  });
  if (error) return dbError(error);

  redirect("/app/edytor?krok=4");
}

// ---------- Krok 4: Portfolio ----------

export async function savePortfolio(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = portfolioSchema.safeParse(parseItems(formData));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Sprawdź dane." };

  const { supabase, user } = await requireUser();
  const ownFolder = `/storage/v1/object/public/media/${user.id}/`;
  if (parsed.data.some((i) => i.kind === "image" && !i.url.includes(ownFolder))) {
    return { error: "Nieprawidłowe zdjęcie w portfolio." };
  }

  const { error } = await supabase.rpc("save_portfolio", {
    p_items: parsed.data.map((i) => ({
      id: i.id,
      kind: i.kind,
      url: i.url,
      brand_name: i.brandName || null,
      caption: null,
    })),
  });
  if (error?.message.includes("portfolio_limit")) {
    return { error: `W darmowym planie zmieścisz maks. ${PORTFOLIO_LIMIT.free} elementów.` };
  }
  if (error) return dbError(error);

  redirect("/app/profil");
}
