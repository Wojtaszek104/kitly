"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { AGE_RANGES, CATEGORIES, MAX_CATEGORIES, PLATFORMS, REGIONS } from "@/lib/options";

export type FormState = { error?: string };

async function requireUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  return { supabase, user };
}

function dbError(error: { code?: string; message: string }): FormState {
  console.error("[edytor] Supabase error:", error);
  const details = process.env.NODE_ENV === "development" ? ` (${error.code}: ${error.message})` : "";
  return { error: `Nie udało się zapisać. Spróbuj ponownie.${details}` };
}

// ---------- Krok 1: O mnie ----------

const aboutSchema = z.object({
  displayName: z.string().trim().min(2, "Podaj imię lub nazwę (min. 2 znaki).").max(60),
  bio: z.string().trim().max(300, "Bio może mieć maks. 300 znaków."),
  city: z.string().trim().max(60),
  region: z.union([z.enum(REGIONS), z.literal("")]),
  categories: z
    .array(z.enum(CATEGORIES))
    .min(1, "Wybierz przynajmniej jedną kategorię.")
    .max(MAX_CATEGORIES, `Wybierz maks. ${MAX_CATEGORIES} kategorie.`),
  avatarUrl: z.union([z.url(), z.literal("")]),
});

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

// Pola liczbowe akceptują "8 400", "8400", "4,8".
const num = (max: number) =>
  z
    .string()
    .transform((v) => v.replace(/\s/g, "").replace(",", "."))
    .refine((v) => v === "" || (!Number.isNaN(Number(v)) && Number(v) >= 0 && Number(v) <= max), {
      message: "Wpisz poprawną liczbę.",
    })
    .transform((v) => (v === "" ? null : Number(v)));

const platformSchema = z.object({
  username: z
    .string()
    .trim()
    .transform((v) => v.replace(/^@/, ""))
    .pipe(z.string().max(60)),
  followers: num(500_000_000),
  avgViews: num(1_000_000_000),
  engagementRate: num(100),
  femalePct: num(100),
  audienceAge: z.union([z.enum(AGE_RANGES), z.literal("")]),
  topCity: z.string().trim().max(60),
  statsAsOf: z.union([z.iso.date(), z.literal("")]),
});

export async function savePlatforms(_prev: FormState, formData: FormData): Promise<FormState> {
  const rows = [];
  for (const [index, p] of PLATFORMS.entries()) {
    const get = (k: string) => String(formData.get(`${p.id}.${k}`) ?? "");
    const parsed = platformSchema.safeParse({
      username: get("username"),
      followers: get("followers"),
      avgViews: get("avgViews"),
      engagementRate: get("engagementRate"),
      femalePct: get("femalePct"),
      audienceAge: get("audienceAge"),
      topCity: get("topCity"),
      statsAsOf: get("statsAsOf"),
    });
    if (!parsed.success) {
      return { error: `${p.label}: ${parsed.error.issues[0]?.message ?? "sprawdź dane."}` };
    }
    const d = parsed.data;
    if (!d.username) continue; // platforma pominięta
    if (d.followers === null) return { error: `${p.label}: podaj liczbę obserwujących.` };
    rows.push({
      platform: p.id,
      username: d.username,
      followers: Math.round(d.followers),
      avg_views: d.avgViews === null ? null : Math.round(d.avgViews),
      engagement_rate: d.engagementRate,
      audience_female_pct: d.femalePct === null ? null : Math.round(d.femalePct),
      audience_age: d.audienceAge || null,
      audience_top_city: d.topCity || null,
      stats_as_of: d.statsAsOf || null,
      sort: index,
    });
  }

  if (rows.length === 0) return { error: "Uzupełnij przynajmniej jedną platformę." };

  const { supabase, user } = await requireUser();

  const del = await supabase.from("social_accounts").delete().eq("profile_id", user.id);
  if (del.error) return dbError(del.error);

  const ins = await supabase
    .from("social_accounts")
    .insert(rows.map((r) => ({ ...r, profile_id: user.id })));
  if (ins.error) return dbError(ins.error);

  redirect("/app/edytor?krok=3");
}
