import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { z } from "zod";
import { CollaborationActions } from "@/components/collaborations/actions-bar";
import { ItemForm } from "@/components/collaborations/item-form";
import { ItemResult } from "@/components/collaborations/item-result";
import { ResultStats } from "@/components/collaborations/result-stats";
import { StatusBadge } from "@/components/collaborations/status-badge";
import { BackLink } from "@/components/ui/back-link";
import { Card } from "@/components/ui/card";
import { CardTitle, PageTitle } from "@/components/ui/heading";
import { COLLABORATION_SELECT, dateLabel, priceLabel, type Collaboration } from "@/lib/collaborations";
import { getAccount } from "@/lib/session";

export const instant = false;
export const metadata: Metadata = { title: "Współpraca – briefkit" };

export default async function CollaborationPage({ params }: PageProps<"/app/wspolprace/[id]">) {
  const { supabase, profile, company } = await getAccount();
  if (!profile && !company) redirect("/app");
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();

  const { data: c } = await supabase
    .from("collaborations")
    .select(COLLABORATION_SELECT)
    .eq("id", id)
    .maybeSingle<Collaboration>();
  if (!c) notFound();

  const side = company ? "company" : "creator";
  const started = c.status === "active" || c.status === "done";
  const items = [...c.collaboration_items].sort((a, b) => a.sort - b.sort);
  const facts: [string, React.ReactNode][] = [
    side === "company"
      ? [
          "Twórca",
          <Link key="t" href={`/@${c.creator_handle}`} className="text-link hover:underline">
            {c.creator_name}
          </Link>,
        ]
      : ["Zamawia", c.company_name],
    ...(c.client_name ? [["Klient", c.client_name] as [string, string]] : []),
    ["Cena", priceLabel(c.price_pln)],
    ...(c.due_date ? [["Termin", dateLabel(c.due_date)] as [string, string]] : []),
    ["Dodano", dateLabel(c.created_at)],
  ];

  return (
    <div className="flex flex-col gap-8">
      <BackLink href="/app/wspolprace">Współprace</BackLink>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <PageTitle className="min-w-0">{c.title}</PageTitle>
        <StatusBadge status={c.status} side={side} />
      </div>
      <Card>
        <dl className="flex flex-wrap gap-x-10 gap-y-4">
          {facts.map(([k, v]) => (
            <div key={k} className="min-w-0">
              <dt className="text-sm text-dim">{k}</dt>
              <dd className="text-lg font-bold break-words">{v}</dd>
            </div>
          ))}
        </dl>
        <CollaborationActions id={c.id} status={c.status} side={side} />
      </Card>
      {side === "company" && started && <ResultStats list={[c]} />}
      <Card>
        <CardTitle>Publikacje</CardTitle>
        {side === "creator" && started && (
          <p className="text-ink-soft">Wklej link po publikacji i wpisz wyświetlenia. Możesz je potem aktualizować.</p>
        )}
        <ul>
          {items.map((i) => (
            <li key={i.id} className="border-b border-line py-4 first:pt-0 last:border-0 last:pb-0">
              {side === "creator" && started ? <ItemForm item={i} /> : <ItemResult item={i} />}
            </li>
          ))}
        </ul>
        {side === "company" && started && (
          <p className="text-sm text-dim">Linki i wyświetlenia podaje twórca. Briefkit nie pobiera ich z platform.</p>
        )}
      </Card>
    </div>
  );
}
