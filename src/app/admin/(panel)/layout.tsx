import { PanelShell } from "@/components/panel/panel-shell";
import { adminNav } from "@/lib/nav";
import { getAccount, requireStaff } from "@/lib/session";

export const instant = false;

export default async function AdminPanelLayout({ children }: { children: React.ReactNode }) {
  const { supabase, user, staff } = await requireStaff();
  const [{ profile, company }, waiting] = await Promise.all([
    getAccount(),
    supabase.from("quote_requests").select("id", { count: "exact", head: true }).is("answered_at", null),
  ]);
  return (
    <PanelShell
      wide
      tag="Admin"
      nav={adminNav(staff === "admin", { quotes: waiting.count ?? 0 })}
      home="/admin"
      user={{ name: user.email ?? "", role: staff === "admin" ? "Administrator" : "Biuro obsługi" }}
      switchTo={
        profile
          ? { href: "/app/profil", label: "Mój profil" }
          : company
            ? { href: "/app/wspolprace", label: "Moja firma" }
            : undefined
      }
    >
      {children}
    </PanelShell>
  );
}
