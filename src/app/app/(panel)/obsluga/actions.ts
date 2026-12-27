"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/session";

export type TeamState = { error?: string; saved?: boolean };

const schema = z.object({ email: z.email("Podaj poprawny adres e-mail."), role: z.enum(["support", "admin", "none"]) });

// To, czy wywołujący jest administratorem, sprawdza funkcja w bazie.
export async function setStaffRole(_prev: TeamState, fd: FormData): Promise<TeamState> {
  const parsed = schema.safeParse({ email: String(fd.get("email") ?? "").trim(), role: fd.get("role") });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Sprawdź dane." };

  const { supabase } = await requireUser();
  const { email, role } = parsed.data;
  const { error } = await supabase.rpc("set_staff_role", { p_email: email, p_role: role === "none" ? null : role });
  if (error) {
    if (error.message.includes("user_not_found"))
      return { error: "Nikt nie ma konta z tym adresem. Ta osoba musi się najpierw zarejestrować." };
    if (error.message.includes("own_role")) return { error: "Nie możesz zmienić własnej roli." };
    console.error("[setStaffRole] Supabase error:", error);
    return { error: "Nie udało się zmienić roli." };
  }
  refresh();
  return { saved: true };
}
