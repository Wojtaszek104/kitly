"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { ITEM_KINDS } from "@/lib/collaborations";
import { handleSchema } from "@/lib/handle";
import { requireUser } from "@/lib/session";

export type FormState = { error?: string; saved?: boolean };

/** Puste pole = null, „12 400” = 12400, cokolwiek innego = błąd. */
const amount = (label: string, max: number) =>
  z
    .string()
    .transform((s) => s.replace(/\s/g, ""))
    .refine((s) => /^\d*$/.test(s) && Number(s) <= max, `${label}: wpisz liczbę do ${max.toLocaleString("pl-PL")}.`)
    .transform((s) => (s === "" ? null : Number(s)));

const newSchema = z.object({
  handle: z
    .string()
    .transform((s) => s.trim().replace(/^.*@/, ""))
    .pipe(handleSchema),
  title: z.string().trim().min(3, "Nazwij współpracę, przynajmniej 3 znaki.").max(100),
  client: z.string().trim().max(80),
  price: amount("Cena", 1_000_000),
  due: z.union([z.iso.date(), z.literal("")]),
});

function dbMessage(where: string, error: { message: string }) {
  if (error.message.includes("creator_not_found")) return "Nie ma opublikowanego profilu o takim nicku.";
  if (error.message.includes("rate_limit")) return "Dziś dodano już 20 współprac. Kolejne możesz dodać jutro.";
  if (error.message.includes("not_allowed")) return "Tej współpracy nie można już zmienić. Odśwież stronę.";
  console.error(`[${where}] Supabase error:`, error);
  return "Nie udało się zapisać. Spróbuj ponownie.";
}

export async function createCollaboration(_prev: FormState, fd: FormData): Promise<FormState> {
  const text = (k: string) => String(fd.get(k) ?? "");
  const parsed = newSchema.safeParse({
    handle: text("handle"),
    title: text("title"),
    client: text("client"),
    price: text("price"),
    due: text("due"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Sprawdź dane." };

  const kinds = ITEM_KINDS.flatMap(({ id }) => {
    const n = Math.min(Math.max(Math.trunc(Number(text(`count.${id}`))) || 0, 0), 31);
    return Array<string>(n).fill(id);
  });
  if (kinds.length === 0) return { error: "Dodaj przynajmniej jedną publikację." };
  if (kinds.length > 30) return { error: "Jedna współpraca może mieć do 30 publikacji." };

  const { supabase } = await requireUser();
  const d = parsed.data;
  const { data, error } = await supabase.rpc("create_collaboration", {
    p_handle: d.handle,
    p_title: d.title,
    p_client: d.client,
    p_price: d.price,
    p_due: d.due || null,
    p_kinds: kinds,
  });
  if (error) return { error: dbMessage("createCollaboration", error) };
  redirect(`/app/wspolprace/${data}`);
}

export async function setStatus(id: string, status: "active" | "declined" | "done"): Promise<FormState> {
  const { supabase } = await requireUser();
  const { error } = await supabase.rpc("set_collaboration_status", { p_id: id, p_status: status });
  if (error) return { error: dbMessage("setStatus", error) };
  refresh();
  return {};
}

export async function cancelCollaboration(id: string): Promise<FormState> {
  const { supabase } = await requireUser();
  const { error } = await supabase.rpc("cancel_collaboration", { p_id: id });
  if (error) return { error: dbMessage("cancelCollaboration", error) };
  redirect("/app/wspolprace");
}

const itemSchema = z.object({
  id: z.uuid(),
  url: z.union([
    z.url({ protocol: /^https?$/, error: "Wklej pełny link, zaczynający się od https://" }).max(500),
    z.literal(""),
  ]),
  views: amount("Wyświetlenia", 2_000_000_000),
});

export async function saveItem(_prev: FormState, fd: FormData): Promise<FormState> {
  const parsed = itemSchema.safeParse({
    id: fd.get("id"),
    url: String(fd.get("url") ?? "").trim(),
    views: String(fd.get("views") ?? ""),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Sprawdź dane." };

  const { supabase } = await requireUser();
  const { id, url, views } = parsed.data;
  const { error } = await supabase.rpc("save_collaboration_item", { p_id: id, p_url: url, p_views: views });
  if (error) return { error: dbMessage("saveItem", error) };
  refresh();
  return { saved: true };
}
