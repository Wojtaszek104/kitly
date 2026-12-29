import { redirect } from "next/navigation";
import { PanelShell } from "@/components/panel/panel-shell";
import { companyNav, creatorNav } from "@/lib/nav";
import { getAccount } from "@/lib/session";

export const instant = false;

/** Panel klienta: twórcy albo firmy. Obsługa briefkit ma osobny panel w /admin. */
export default async function ClientPanelLayout({ children }: { children: React.ReactNode }) {
  const { supabase, profile, company, staff } = await getAccount();
  const switchTo = staff ? { href: "/admin", label: "Administracja" } : undefined;

  if (company) {
    return (
      <PanelShell
        nav={companyNav("/app")}
        home="/app/wspolprace"
        user={{ name: company.name, role: company.kind === "agency" ? "Konto agencji" : "Konto firmy" }}
        switchTo={switchTo}
      >
        {children}
      </PanelShell>
    );
  }
  if (!profile) redirect("/app");

  const [unread, invited] = await Promise.all([
    supabase.from("messages").select("id", { count: "exact", head: true }).is("read_at", null),
    supabase.from("collaborations").select("id", { count: "exact", head: true }).eq("status", "invited"),
  ]);
  return (
    <PanelShell
      nav={creatorNav("/app", { unread: unread.count ?? 0, invited: invited.count ?? 0 })}
      home="/app/profil"
      user={{ name: profile.display_name, role: `@${profile.handle}`, avatarUrl: profile.avatar_url }}
      switchTo={switchTo}
    >
      {children}
    </PanelShell>
  );
}
