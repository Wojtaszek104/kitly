import { redirect } from "next/navigation";
import { AuthShell } from "@/components/auth/auth-shell";
import { handleSchema } from "@/lib/handle";
import { getAccount } from "@/lib/session";
import { StartChoice } from "./start-choice";

// Strona zależy od zalogowanego użytkownika, więc nawigacja do niej nie może być natychmiastowa.
export const instant = false;

export default async function StartPage({ searchParams }: PageProps<"/app/start">) {
  const query = await searchParams; // po powrocie z Google
  const { user, profile, company, staff } = await getAccount();
  if (profile || company || staff) redirect("/app");

  const nick = handleSchema.safeParse(query.nick ?? user.user_metadata?.nick);

  return (
    <AuthShell>
      <StartChoice
        nick={nick.success ? nick.data : ""}
        initial={query.typ === "firma" || user.user_metadata?.account === "company" ? "company" : "creator"}
      />
    </AuthShell>
  );
}
