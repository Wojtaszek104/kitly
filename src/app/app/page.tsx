import { redirect } from "next/navigation";
import { getAccount } from "@/lib/session";

export const instant = false;

/** Każda rola trafia po zalogowaniu na swój pierwszy ekran. */
export default async function AppHome() {
  const { profile, company, staff } = await getAccount();
  if (company) redirect("/app/wspolprace");
  if (profile) redirect(profile.is_public ? "/app/statystyki" : "/app/profil");
  if (staff) redirect("/app/obsluga");
  redirect("/app/start");
}
