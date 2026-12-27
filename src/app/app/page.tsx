import { redirect } from "next/navigation";
import { requireProfile } from "@/lib/session";

export const instant = false;

/** Po zalogowaniu: statystyki, a jeśli profil jest jeszcze szkicem, to najpierw profil. */
export default async function AppHome() {
  const { profile } = await requireProfile();
  redirect(profile.is_public ? "/app/statystyki" : "/app/profil");
}
