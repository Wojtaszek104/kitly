"use server";

import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

export type ContactState = { error?: string; sent?: boolean };

const schema = z.object({
  handle: z.string().max(30),
  name: z.string().trim().min(2, "Podaj imię lub nazwę firmy.").max(80),
  email: z.email("Podaj poprawny adres e-mail.").max(200),
  offer: z.union([z.uuid(), z.literal("")]),
  body: z.string().trim().min(10, "Napisz trochę więcej, przynajmniej 10 znaków.").max(2000),
});

export async function sendMessage(_prev: ContactState, fd: FormData): Promise<ContactState> {
  if (fd.get("website")) return { sent: true };

  const parsed = schema.safeParse({
    handle: fd.get("handle") ?? "",
    name: fd.get("name") ?? "",
    email: String(fd.get("email") ?? "").trim(),
    offer: fd.get("offer") ?? "",
    body: fd.get("body") ?? "",
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Sprawdź dane." };

  const d = parsed.data;
  const supabase = await createClient();
  const { error } = await supabase.rpc("send_message", {
    p_handle: d.handle,
    p_name: d.name,
    p_email: d.email,
    p_offer_id: d.offer || null,
    p_body: d.body,
  });
  if (!error) return { sent: true };

  if (error.message.includes("rate_limit"))
    return { error: "Wysłano już dziś kilka wiadomości. Spróbuj ponownie jutro." };
  console.error("[sendMessage] Supabase error:", error);
  return { error: "Nie udało się wysłać wiadomości. Spróbuj ponownie za chwilę." };
}
