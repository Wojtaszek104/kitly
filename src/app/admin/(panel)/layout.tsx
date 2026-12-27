import { PanelShell } from "@/components/panel/panel-shell";
import { adminNav } from "@/lib/nav";
import { getAccount, requireStaff } from "@/lib/session";

export const instant = false;

export default async function AdminPanelLayout({ children }: { children: React.ReactNode }) {
  const { user, staff } = await requireStaff();
  const { profile, company } = await getAccount();
  return (
    <PanelShell
      wide
      tag="Admin"
      nav={adminNav(staff === "admin")}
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
