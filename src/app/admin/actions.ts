"use server";

import { refresh, revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireStaff } from "@/lib/session";

export type OpenViewState = { error?: string };

const schema = z.object({
  id: z.guid(),
  reason: z.enum(["request", "bug", "verification"]),
  start: z.enum(["statystyki", "wspolprace"]),
  note: z.string().trim().max(300),
});

export async function openAccountView(_prev: OpenViewState, fd: FormData): Promise<OpenViewState> {
  const parsed = schema.safeParse({
    id: fd.get("id"),
    reason: fd.get("reason"),
    start: fd.get("start"),
    note: fd.get("note") ?? "",
  });
  if (!parsed.success) return { error: "Wybierz powód i skróć notatkę do 300 znaków." };

  const { supabase } = await requireStaff();
  const { id, reason, start, note } = parsed.data;
  const { error } = await supabase.rpc("open_account_view", { p_id: id, p_reason: reason, p_note: note });
  if (error) {
    if (error.message.includes("not_allowed"))
      return { error: "Konta zespołu briefkit może oglądać tylko administrator." };
    console.error("[openAccountView] Supabase error:", error);
    return { error: "Nie udało się otworzyć podglądu. Spróbuj ponownie." };
  }
  // Bez tego przeglądarka użyłaby zapamiętanej wersji sprzed otwarcia podglądu.
  revalidatePath("/admin", "layout");
  redirect(`/admin/podglad/${id}/${start}`);
}

export async function closeAccountView(id: string) {
  const { supabase } = await requireStaff();
  const { error } = await supabase.rpc("close_account_view", { p_id: id });
  if (error) console.error("[closeAccountView] Supabase error:", error);
  revalidatePath("/admin", "layout");
  redirect(`/admin/klienci?klient=${id}`);
}

export type PlanState = { error?: string };

const planSchema = z.object({ id: z.guid(), days: z.enum(["0", "30", "365"]) });

/** Ręczne nadanie albo odebranie Premium, np. testerom. Rolę administratora sprawdza baza. */
export async function setClientPlan(_prev: PlanState, fd: FormData): Promise<PlanState> {
  const parsed = planSchema.safeParse({ id: fd.get("id"), days: fd.get("days") });
  if (!parsed.success) return { error: "Wybierz okres z listy." };
  const { supabase } = await requireStaff();
  const days = Number(parsed.data.days);
  const { error } = await supabase.rpc("set_client_plan", { p_id: parsed.data.id, p_days: days || null });
  if (error) {
    console.error("[setClientPlan] Supabase error:", error);
    return { error: "Nie udało się zmienić planu." };
  }
  refresh();
  return {};
}
