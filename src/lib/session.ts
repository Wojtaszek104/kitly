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

export type Company = { id: string; kind: "company" | "agency"; name: string; city: string | null };
export type StaffRole = "support" | "admin";

/**
 * Kim jest zalogowana osoba. Konto to twórca albo firma, a rola w obsłudze briefkit jest dodatkiem.
 * Ukrywanie zakładek to tylko wygoda: dostępu do danych pilnuje baza (RLS i funkcje).
 */
export const getAccount = cache(async () => {
  const { supabase, user } = await requireUser();
  const [profile, company, staff] = await Promise.all([
    supabase
      .from("profiles")
      .select("handle, display_name, avatar_url, is_public, contact_email")
      .eq("id", user.id)
      .maybeSingle(),
    supabase.from("companies").select("id, kind, name, city").maybeSingle<Company>(),
    supabase.from("staff").select("role").eq("user_id", user.id).maybeSingle<{ role: StaffRole }>(),
  ]);
  return { supabase, user, profile: profile.data, company: company.data, staff: staff.data?.role ?? null };
});

/** Strony tylko dla twórców. Innych odsyła do /app, które wybierze właściwy ekran. */
export const requireProfile = cache(async () => {
  const { supabase, user, profile } = await getAccount();
  if (!profile) redirect("/app");
  return { supabase, user, profile };
});

export const requireCompany = cache(async () => {
  const { supabase, user, company } = await getAccount();
  if (!company) redirect("/app");
  return { supabase, user, company };
});

/** Weryfikacja dwuetapowa: czy konto ma połączoną aplikację i czy w tej sesji podano już kod. */
export const getSecondStep = cache(async () => {
  const { supabase, user } = await requireUser();
  const { data } = await supabase.auth.getClaims();
  return {
    factorId: user.factors?.find((f) => f.factor_type === "totp" && f.status === "verified")?.id,
    passed: data?.claims.aal === "aal2",
  };
});

/** Obsługa briefkit, zawsze po podaniu kodu z aplikacji. Baza sprawdza to samo w my_staff_role(). */
export const requireStaff = cache(async () => {
  const { supabase, user, staff } = await getAccount();
  if (!staff) redirect("/app");
  if (!(await getSecondStep()).passed) redirect("/weryfikacja");
  return { supabase, user, staff };
});

/** Statystyki serwisu i zespół widzi tylko administrator. Biuro obsługi wraca do listy klientów. */
export const requireAdmin = cache(async () => {
  const account = await requireStaff();
  if (account.staff !== "admin") redirect("/admin/klienci");
  return account;
});
