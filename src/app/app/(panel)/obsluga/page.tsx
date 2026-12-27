import type { Metadata } from "next";
import Form from "next/form";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/field";
import { CardTitle, PageTitle } from "@/components/ui/heading";
import { dateLabel, STATUS, type Collaboration } from "@/lib/collaborations";
import { requireStaff, type StaffRole } from "@/lib/session";
import { TeamCard } from "./team-card";

export const instant = false;
export const metadata: Metadata = { title: "Obsługa – kitly" };

type Account = {
  kind: "creator" | "company" | "agency";
  name: string;
  handle: string | null;
  email: string;
  city: string | null;
  is_public: boolean | null;
  created_at: string;
};
type FoundCollaboration = Pick<
  Collaboration,
  "id" | "title" | "company_name" | "creator_handle" | "status" | "created_at"
>;

const KIND = { creator: "Twórca", company: "Firma", agency: "Agencja" };

/** Podgląd kont i współprac. Treści wiadomości od marek obsługa celowo nie widzi. */
export default async function SupportPage({ searchParams }: PageProps<"/app/obsluga">) {
  const { supabase, user, staff } = await requireStaff();
  const { q } = await searchParams;
  const query = typeof q === "string" ? q.slice(0, 100) : "";

  const [accounts, collaborations, team] = await Promise.all([
    supabase.rpc("staff_accounts", { p_query: query }),
    supabase.rpc("staff_collaborations", { p_query: query }),
    staff === "admin" ? supabase.rpc("staff_team") : null,
  ]);
  const failed = accounts.error ?? collaborations.error;
  if (failed) console.error("[obsluga] Supabase error:", failed);
  const people = (accounts.data ?? []) as Account[];
  const deals = (collaborations.data ?? []) as FoundCollaboration[];

  return (
    <div className="flex flex-col gap-8">
      <PageTitle>Obsługa</PageTitle>
      <Form action="/app/obsluga" className="flex flex-wrap gap-3" role="search">
        <Input
          name="q"
          type="search"
          defaultValue={query}
          aria-label="Szukaj"
          placeholder="Nazwa, nick lub e-mail"
          className="max-w-md flex-1"
        />
        <Button type="submit">Szukaj</Button>
      </Form>
      {failed && <Alert>Nie udało się wczytać danych. Spróbuj ponownie.</Alert>}

      <Card>
        <CardTitle>Konta</CardTitle>
        {people.length === 0 && <p className="text-dim">Brak wyników.</p>}
        <ul>
          {people.map((a) => (
            <li
              key={`${a.kind}${a.email}`}
              className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-b border-line py-3 last:border-0"
            >
              <div className="min-w-0">
                <p className="font-bold break-words">
                  {a.name} {a.handle && <span className="font-medium text-dim">@{a.handle}</span>}
                </p>
                <p className="text-sm break-words text-ink-soft">
                  {a.email}, od {dateLabel(a.created_at)}
                </p>
              </div>
              <div className="flex gap-2">
                {a.is_public === false && <Badge tone="muted">Szkic</Badge>}
                <Badge>{KIND[a.kind]}</Badge>
              </div>
            </li>
          ))}
        </ul>
      </Card>

      <Card>
        <CardTitle>Współprace</CardTitle>
        {deals.length === 0 && <p className="text-dim">Brak wyników.</p>}
        <ul>
          {deals.map((c) => (
            <li
              key={c.id}
              className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-b border-line py-3 last:border-0"
            >
              <div className="min-w-0">
                <p className="font-bold break-words">{c.title}</p>
                <p className="text-sm break-words text-ink-soft">
                  {c.company_name} i @{c.creator_handle}, {dateLabel(c.created_at)}
                </p>
              </div>
              <Badge tone={STATUS[c.status].tone}>{STATUS[c.status].label}</Badge>
            </li>
          ))}
        </ul>
      </Card>

      {staff === "admin" && (
        <TeamCard me={user.id} team={(team?.data ?? []) as { user_id: string; email: string; role: StaffRole }[]} />
      )}
    </div>
  );
}
