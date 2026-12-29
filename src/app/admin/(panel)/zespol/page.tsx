import type { Metadata } from "next";
import { AdminTitle } from "@/components/admin/admin-title";
import { Alert } from "@/components/ui/alert";
import { requireAdmin, type StaffRole } from "@/lib/session";
import { TeamCard } from "./team-card";

export const instant = false;
export const metadata: Metadata = { title: "Zespół – briefkit" };

export default async function TeamPage() {
  const { supabase, user } = await requireAdmin();
  const { data, error } = await supabase.rpc("staff_team");
  if (error) console.error("[zespol] Supabase error:", error);
  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <AdminTitle hint="Biuro obsługi widzi tylko Klientów. Administrator ma też Statystyki i Zespół.">
        Zespół
      </AdminTitle>
      {error && <Alert>Nie udało się wczytać zespołu. Spróbuj ponownie.</Alert>}
      <TeamCard me={user.id} team={(data ?? []) as { user_id: string; email: string; role: StaffRole }[]} />
    </div>
  );
}
