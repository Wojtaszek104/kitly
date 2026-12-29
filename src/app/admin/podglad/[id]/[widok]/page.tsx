import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { z } from "zod";
import { closeAccountView } from "@/app/admin/actions";
import { CollaborationRow } from "@/components/collaborations/collaboration-row";
import { ResultStats } from "@/components/collaborations/result-stats";
import { KitCard } from "@/components/kit/kit-card";
import { ContentChecklist } from "@/components/panel/content-checklist";
import { PanelNav } from "@/components/panel/panel-nav";
import { ProfileStatus } from "@/components/panel/profile-status";
import { StatsView } from "@/components/panel/stats-view";
import { ProfileTemplate } from "@/components/profile/templates";
import { Button, ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { CardTitle, PageTitle } from "@/components/ui/heading";
import type { Collaboration } from "@/lib/collaborations";
import { toKitData } from "@/lib/kit-data";
import { companyNav, creatorNav } from "@/lib/nav";
import { toLoadedProfile } from "@/lib/profile";
import { requireStaff } from "@/lib/session";
import { daysAgo, type DayViews } from "@/lib/stats";
import { CUSTOM, TEMPLATES } from "@/lib/templates";

export const instant = false;
export const metadata: Metadata = { title: "Podgląd konta – briefkit" };

type Snapshot = {
  expires_at: string;
  company: { name: string; kind: "company" | "agency"; city: string | null } | null;
  profile: Parameters<typeof toLoadedProfile>[0] | null;
  views: DayViews[];
  messages: string[];
  collaborations: Collaboration[];
};

/**
 * Te same ekrany, które widzi klient, zbudowane z jednego odczytu. Nie logujemy się na jego konto,
 * więc nie da się tu niczego zmienić. Dostęp i jego czas sprawdza baza (account_view).
 */
export default async function AccountViewPage({ params, searchParams }: PageProps<"/admin/podglad/[id]/[widok]">) {
  const { supabase } = await requireStaff();
  const { id, widok } = await params;
  if (!z.guid().safeParse(id).success) notFound();

  const { data, error } = await supabase.rpc("account_view", { p_id: id });
  if (error) console.error("[podglad] Supabase error:", error);
  // Bez redirect(): Next.js zapamiętałby go i odsyłał stąd także po otwarciu nowego podglądu.
  if (!data) return <Expired clientId={id} />;
  const snapshot = data as Snapshot;
  const { company, profile, collaborations } = snapshot;

  const base = `/admin/podglad/${id}`;
  const nav = company ? companyNav(base) : creatorNav(base);
  const tab = widok;
  if (!nav.some((n) => n.href === `${base}/${tab}`)) notFound();
  const { okres } = await searchParams;

  return (
    <div className="min-h-dvh">
      <div className="sticky top-0 z-30 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 bg-tag text-on-tag px-5 py-2.5">
        <p className="font-bold">
          Oglądasz panel: {company?.name ?? profile?.display_name}.{" "}
          <span className="font-semibold">
            Tylko odczyt, do{" "}
            {new Date(snapshot.expires_at).toLocaleTimeString("pl-PL", {
              timeZone: "Europe/Warsaw",
              hour: "2-digit",
              minute: "2-digit",
            })}
          </span>
        </p>
        <form action={closeAccountView.bind(null, id)}>
          <Button type="submit" variant="dark" size="sm">
            Zakończ podgląd
          </Button>
        </form>
      </div>
      <div className="lg:grid lg:grid-cols-[16rem_minmax(0,1fr)]">
        <aside className="border-line bg-surface p-4 max-lg:hidden max-lg:p-0 lg:min-h-[calc(100dvh-4rem)] lg:border-r">
          <PanelNav items={nav} />
        </aside>
        <div className="lg:hidden">
          <PanelNav items={nav} />
        </div>
        <main className="w-full max-w-6xl min-w-0 px-5 pt-8 pb-28 sm:px-8 lg:px-12 lg:py-12">
          {tab === "wspolprace" ? (
            <Collaborations list={collaborations} company={Boolean(company)} />
          ) : company ? (
            <div className="flex max-w-2xl flex-col gap-8">
              <PageTitle>Dane firmy</PageTitle>
              <Card>
                <p className="text-lg font-bold">{company.name}</p>
                <p className="text-ink-soft">{company.city ?? "Miasto nie jest podane"}</p>
              </Card>
            </div>
          ) : (
            profile && (
              <CreatorTab tab={tab} base={base} days={okres === "30" ? 30 : 7} profile={profile} snapshot={snapshot} />
            )
          )}
        </main>
      </div>
    </div>
  );
}

function Expired({ clientId }: { clientId: string }) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-lg flex-col items-start justify-center gap-5 px-5">
      <PageTitle hint="Podgląd trwa 30 minut. Żeby zajrzeć ponownie, podaj powód na karcie klienta.">
        Ten podgląd jest zakończony
      </PageTitle>
      <ButtonLink href={`/admin/klienci?klient=${clientId}`}>Karta klienta</ButtonLink>
    </main>
  );
}

type CreatorProps = {
  tab: string;
  base: string;
  days: number;
  profile: NonNullable<Snapshot["profile"]>;
  snapshot: Snapshot;
};

function CreatorTab({ tab, base, days, profile, snapshot }: CreatorProps) {
  if (tab === "statystyki") {
    const since = daysAgo(days - 1);
    return (
      <StatsView
        rows={snapshot.views}
        messages={snapshot.messages.filter((m) => m >= since).length}
        days={days}
        base={base}
      />
    );
  }
  if (tab === "profil") {
    const kit = toKitData(profile);
    return (
      <div className="flex flex-col gap-8">
        <PageTitle>Profil</PageTitle>
        <div className="grid gap-8 xl:grid-cols-[1.3fr_1fr] xl:gap-12">
          <div className="flex min-w-0 flex-col gap-5">
            <Card>
              <ProfileStatus handle={profile.handle} isPublic={profile.is_public} />
            </Card>
            <ContentChecklist kit={kit} editable={false} />
          </div>
          <aside className="mx-auto w-full max-w-sm">
            <KitCard kit={kit} hints />
          </aside>
        </div>
      </div>
    );
  }
  if (tab === "wiadomosci") {
    return (
      <div className="flex flex-col gap-8">
        <PageTitle>Wiadomości</PageTitle>
        <Card>
          <CardTitle>W skrzynce: {snapshot.messages.length}</CardTitle>
          <p className="max-w-xl text-ink-soft">
            Treści i nadawców nie pokazujemy obsłudze, bo to prywatna korespondencja klienta z markami. Jeśli problem
            dotyczy konkretnej wiadomości, poproś klienta o zrzut ekranu.
          </p>
        </Card>
      </div>
    );
  }
  const { template, view, layout } = toLoadedProfile(profile);
  return (
    <div className="flex flex-col gap-8">
      <PageTitle
        hint={
          template === CUSTOM
            ? "Klient używa własnego układu z konfiguratora."
            : `Klient używa szablonu ${TEMPLATES.find((t) => t.id === template)?.name}.`
        }
      >
        Szablony
      </PageTitle>
      <div className="still overflow-hidden rounded-3xl border border-line" inert>
        <ProfileTemplate template={template} layout={layout} p={view} contact={null} />
      </div>
    </div>
  );
}

function Collaborations({ list, company }: { list: Collaboration[]; company: boolean }) {
  return (
    <div className="flex flex-col gap-8">
      <PageTitle>Współprace</PageTitle>
      {list.length === 0 && <p className="text-lg text-ink-soft">Klient nie ma jeszcze współprac.</p>}
      {company && list.length > 0 && <ResultStats list={list} />}
      {list.length > 0 && (
        <ul className="overflow-hidden rounded-3xl border border-line bg-surface">
          {list.map((c) => (
            <CollaborationRow key={c.id} item={c} side={company ? "company" : "creator"} linked={false} />
          ))}
        </ul>
      )}
    </div>
  );
}
