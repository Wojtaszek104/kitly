"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/session";
import { collaborationItemSchema, collaborationSchema, parseItemCounts } from "@/lib/validation";

export type FormState = { error?: string; saved?: boolean };

function dbMessage(where: string, error: { message: string }) {
  if (error.message.includes("creator_not_found")) return "Nie ma opublikowanego profilu o takim nicku.";
  if (error.message.includes("rate_limit")) return "Dziś dodano już 20 współprac. Kolejne możesz dodać jutro.";
  if (error.message.includes("not_allowed")) return "Tej współpracy nie można już zmienić. Odśwież stronę.";
  console.error(`[${where}] Supabase error:`, error);
  return "Nie udało się zapisać. Spróbuj ponownie.";
}

export async function createCollaboration(_prev: FormState, fd: FormData): Promise<FormState> {
  const text = (k: string) => String(fd.get(k) ?? "");
  const parsed = collaborationSchema.safeParse({
    handle: text("handle"),
    title: text("title"),
    client: text("client"),
    price: text("price"),
    due: text("due"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Sprawdź dane." };

  const { kinds, error: kindsError } = parseItemCounts(fd);
  if (kindsError) return { error: kindsError };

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

export async function saveItem(_prev: FormState, fd: FormData): Promise<FormState> {
  const parsed = collaborationItemSchema.safeParse({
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
