"use server";

import { revalidatePath } from "next/cache";
import { layoutSchema } from "@/lib/builder/schema";
import { requireUser } from "@/lib/session";
import { CUSTOM } from "@/lib/templates";

type Result = { error?: string };

// Premium sprawdza wyzwalacz w bazie (migracja 0007), więc nie da się go obejść z przeglądarki.
function explain(where: string, error: { message: string }): Result {
  if (error.message.includes("premium_required")) return { error: "Zapisywanie własnego układu wymaga Premium." };
  if (error.message.includes("layout_size"))
    return { error: "Strona jest za duża. Skróć teksty albo usuń kilka sekcji." };
  console.error(`[${where}] Supabase error:`, error);
  return { error: "Nie udało się zapisać. Spróbuj ponownie." };
}

/** Zdjęcia tylko z naszego magazynu, żeby profil nie ładował obcych plików. */
const STORAGE = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/media/`;

export async function saveLayout(input: unknown): Promise<Result> {
  const parsed = layoutSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Układ strony ma błąd." };
  const layout = parsed.data;
  if (layout.blocks.some((b) => b.type === "image" && b.props.url && !b.props.url.startsWith(STORAGE))) {
    return { error: "Wgraj zdjęcie z dysku zamiast podawać jego adres." };
  }

  const { supabase, user } = await requireUser();
  const { error } = await supabase
    .from("media_kits")
    .update({ layout })
    .eq("profile_id", user.id)
    .eq("is_default", true);
  if (error) return explain("saveLayout", error);
  revalidatePath("/app/szablony");
  return {};
}

export async function applyCustomLayout(): Promise<Result> {
  const { supabase, user } = await requireUser();
  const { error } = await supabase
    .from("media_kits")
    .update({ template: CUSTOM })
    .eq("profile_id", user.id)
    .eq("is_default", true);
  if (error) return explain("applyCustomLayout", error);
  revalidatePath("/app/szablony");
  return {};
}

export async function registerInterest(): Promise<Result> {
  const { supabase, user } = await requireUser();
  const { error } = await supabase.from("feature_interest").insert({ profile_id: user.id, feature: "configurator" });
  // 23505: ta osoba już się zgłosiła.
  if (error && error.code !== "23505") return explain("registerInterest", error);
  return {};
}
