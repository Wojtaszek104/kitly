"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { parseFirstOffer } from "@/lib/first-offer";
import { requireUser } from "@/lib/session";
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

  const { supabase, user } = await requireUser();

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

  // Stawka policzona przed rejestracją. Profil już jest, więc błąd tutaj nie może zatrzymać zakładania konta.
  const offer = parseFirstOffer(user.user_metadata?.offer, user.user_metadata?.offer_price);
  if (offer) {
    const { error } = await supabase.rpc("save_offers", {
      p_items: [
        {
          id: crypto.randomUUID(),
          title: offer.title,
          description: null,
          price_type: "from",
          price_pln: offer.price,
        },
      ],
    });
    if (error) console.error("[createProfile] first offer:", error);
  }

  redirect("/app/edytor");
}

export type CompanyState = { error?: string };

const companySchema = z.object({
  kind: z.enum(["company", "agency"]),
  name: z.string().trim().min(2, "Podaj nazwę firmy (min. 2 znaki).").max(80),
  city: z.string().trim().max(60),
});

export async function createCompany(_prev: CompanyState, fd: FormData): Promise<CompanyState> {
  const parsed = companySchema.safeParse({
    kind: fd.get("kind"),
    name: fd.get("name") ?? "",
    city: fd.get("city") ?? "",
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Sprawdź dane." };

  const { supabase } = await requireUser();
  const { kind, name, city } = parsed.data;
  const { error } = await supabase.rpc("create_company", { p_kind: kind, p_name: name, p_city: city });
  if (error) {
    if (error.message.includes("account_exists")) redirect("/app");
    console.error("[createCompany] Supabase error:", error);
    return { error: "Nie udało się założyć konta firmy. Spróbuj ponownie." };
  }
  redirect("/app/wspolprace");
}
