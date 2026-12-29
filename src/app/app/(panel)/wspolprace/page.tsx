import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { CollaborationRow } from "@/components/collaborations/collaboration-row";
import { ResultStats } from "@/components/collaborations/result-stats";
import { CopyLink } from "@/components/panel/copy-link";
import { Alert } from "@/components/ui/alert";
import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { CardTitle, PageTitle } from "@/components/ui/heading";
import { COLLABORATION_SELECT, type Collaboration } from "@/lib/collaborations";
import { cx } from "@/lib/cx";
import { getAccount } from "@/lib/session";

export const instant = false;
export const metadata: Metadata = { title: "Współprace – briefkit" };

export default async function CollaborationsPage({ searchParams }: PageProps<"/app/wspolprace">) {
  const { supabase, profile, company } = await getAccount();
  if (!profile && !company) redirect("/app");
  const { klient } = await searchParams;

  // RLS zwraca tylko współprace, w których to konto jest jedną ze stron.
  const { data, error } = await supabase
    .from("collaborations")
    .select(COLLABORATION_SELECT)
    .order("created_at", { ascending: false })
    .limit(300)
    .returns<Collaboration[]>();
  if (error) console.error("[wspolprace] Supabase error:", error);

  const all = data ?? [];
  const clients = [...new Set(all.map((c) => c.client_name).filter((c) => c !== null))].sort();
  const client = company && typeof klient === "string" && clients.includes(klient) ? klient : null;
  const list = client ? all.filter((c) => c.client_name === client) : all;

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-end justify-between gap-5">
        <PageTitle>Współprace</PageTitle>
        {company && all.length > 0 && <ButtonLink href="/app/wspolprace/nowa">Dodaj współpracę</ButtonLink>}
      </div>

      {error && <Alert>Współprace są chwilowo niedostępne. Spróbuj ponownie później.</Alert>}

      {!error && all.length === 0 && (
        <Card className="items-start">
          <CardTitle>{company ? "Dodaj pierwszą współpracę" : "Nie masz jeszcze współprac"}</CardTitle>
          <p className="max-w-xl text-ink-soft">
            {company
              ? "Podaj nick twórcy na briefkit i wpisz, co u niego zamawiasz. Gdy potwierdzi, zobaczysz tu linki do publikacji i wyświetlenia."
              : "Gdy firma lub agencja doda współpracę z Tobą, zaproszenie pojawi się tutaj. Wystarczy, że zna Twój link."}
          </p>
          {company ? (
            <ButtonLink href="/app/wspolprace/nowa">Dodaj współpracę</ButtonLink>
          ) : (
            profile?.is_public && <CopyLink path={`/@${profile.handle}`} />
          )}
        </Card>
      )}

      {all.length > 0 && (
        <>
          {clients.length > 0 && company && (
            <nav aria-label="Klient" className="flex flex-wrap gap-2">
              {[null, ...clients].map((c) => (
                <Link
                  key={c ?? ""}
                  href={c ? `/app/wspolprace?klient=${encodeURIComponent(c)}` : "/app/wspolprace"}
                  aria-current={c === client ? "true" : undefined}
                  className={cx(
                    "flex min-h-11 max-w-full items-center rounded-full border px-4 text-sm font-bold transition-colors",
                    c === client ? "border-violet bg-violet text-white" : "border-line bg-surface hover:border-violet",
                  )}
                >
                  <span className="truncate">{c ?? "Wszyscy klienci"}</span>
                </Link>
              ))}
            </nav>
          )}
          {company && <ResultStats list={list} />}
          <ul className="overflow-hidden rounded-3xl border border-line bg-surface">
            {list.map((c) => (
              <CollaborationRow key={c.id} item={c} side={company ? "company" : "creator"} />
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
