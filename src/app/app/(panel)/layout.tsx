import { redirect } from "next/navigation";
import { Logo } from "@/components/brand/logo";
import { PanelNav, type PanelRole } from "@/components/panel/panel-nav";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { getAccount } from "@/lib/session";
import { signOut } from "../actions";

export const instant = false;

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const { supabase, user, profile, company, staff } = await getAccount();
  if (!profile && !company && !staff) redirect("/app/start");

  const roles: PanelRole[] = [];
  if (profile) roles.push("creator");
  if (company) roles.push("company");
  if (staff) roles.push("staff");

  const badges: Record<string, number> = {};
  if (profile) {
    const [unread, invited] = await Promise.all([
      supabase.from("messages").select("id", { count: "exact", head: true }).is("read_at", null),
      supabase.from("collaborations").select("id", { count: "exact", head: true }).eq("status", "invited"),
    ]);
    badges["/app/wiadomosci"] = unread.count ?? 0;
    badges["/app/wspolprace"] = invited.count ?? 0;
  }

  const name = profile?.display_name ?? company?.name ?? user.email ?? "Obsługa";
  const role = profile
    ? `@${profile.handle}`
    : company
      ? company.kind === "agency"
        ? "Konto agencji"
        : "Konto firmy"
      : staff === "admin"
        ? "Administrator"
        : "Biuro obsługi";

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[17rem_minmax(0,1fr)]">
      <aside className="border-line bg-white max-lg:border-b lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col lg:gap-8 lg:border-r lg:p-5">
        <div className="flex h-16 items-center justify-between px-5 lg:h-auto lg:px-3 lg:pt-3">
          <Logo href="/app" />
          <form action={signOut} className="lg:hidden">
            <Button type="submit" variant="quiet" size="sm" className="-mr-3">
              Wyloguj
            </Button>
          </form>
        </div>

        <PanelNav roles={roles} badges={badges} />

        <div className="hidden flex-col gap-3 border-t border-line pt-5 lg:flex">
          <div className="flex items-center gap-3 px-3">
            <Avatar src={profile?.avatar_url ?? null} name={name} className="size-10" />
            <div className="min-w-0">
              <p className="truncate font-bold">{name}</p>
              <p className="truncate text-sm text-dim">{role}</p>
            </div>
          </div>
          <form action={signOut}>
            <Button type="submit" variant="quiet" size="sm" className="w-full">
              Wyloguj
            </Button>
          </form>
        </div>
      </aside>

      <main className="w-full max-w-6xl px-5 pt-8 pb-28 sm:px-8 lg:px-12 lg:py-12">{children}</main>
    </div>
  );
}
