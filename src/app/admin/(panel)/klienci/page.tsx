import { ChevronDown, ChevronUp } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { AdminTitle } from "@/components/admin/admin-title";
import { ClientFilters } from "@/components/admin/client-filters";
import { ClientPanel } from "@/components/admin/client-panel";
import { ClientSearch } from "@/components/admin/client-search";
import { Alert } from "@/components/ui/alert";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import {
  CLIENT_TYPES,
  listHref,
  parseListState,
  relativeDay,
  searchTerm,
  typeLabel,
  type ClientDetails,
  type ClientList,
  type ListState,
} from "@/lib/admin";
import { cx } from "@/lib/cx";
import { requireStaff } from "@/lib/session";

export const instant = false;
export const metadata: Metadata = { title: "Klienci – briefkit" };

const number = new Intl.NumberFormat("pl-PL");

export default async function ClientsPage({ searchParams }: PageProps<"/admin/klienci">) {
  const { supabase, staff } = await requireStaff();
  const state = parseListState(await searchParams);

  const [list, details] = await Promise.all([
    supabase.rpc("admin_clients", {
      p_query: searchTerm(state.q),
      p_type: state.typ,
      p_plan: state.plan,
      p_state: state.stan,
      p_login: state.logowanie,
      p_sort: state.sort,
      p_desc: state.kierunek !== "asc",
      p_page: state.strona,
    }),
    state.klient ? supabase.rpc("admin_client", { p_id: state.klient }) : null,
  ]);
  if (list.error) console.error("[klienci] Supabase error:", list.error);
  if (details?.error) console.error("[klient] Supabase error:", details.error);

  const data = list.data as ClientList | null;
  const client = (details?.data ?? null) as ClientDetails | null;
  const all = Object.values(data?.counts ?? {}).reduce((a, b) => a + b, 0);
  const pages = data ? Math.max(Math.ceil(data.total / data.size), 1) : 1;
  const filtered = Boolean(state.q || state.typ || state.plan || state.stan || state.logowanie);

  return (
    <div className={cx("grid gap-8", client && "xl:grid-cols-[minmax(0,1fr)_26rem]")}>
      <div className="flex min-w-0 flex-col gap-5">
        <AdminTitle>Klienci</AdminTitle>
        <ClientSearch state={state} firstId={data?.rows[0]?.id ?? null} />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <nav aria-label="Typ konta" className="-mx-1 flex max-w-full gap-1 overflow-x-auto p-1">
            {[{ id: null, plural: "Wszyscy" }, ...CLIENT_TYPES].map((t) => (
              <Link
                key={t.id ?? "all"}
                href={listHref(state, { typ: t.id })}
                scroll={false}
                aria-current={state.typ === t.id ? "true" : undefined}
                className={cx(
                  "flex min-h-10 shrink-0 items-center gap-2 rounded-lg px-3 text-sm font-bold transition-colors",
                  state.typ === t.id ? "bg-lilac text-link-deep" : "text-ink-soft hover:bg-mist",
                )}
              >
                {t.plural}
                <span className="font-semibold text-dim tabular-nums">
                  {number.format(t.id ? (data?.counts[t.id] ?? 0) : all)}
                </span>
              </Link>
            ))}
          </nav>
          <ClientFilters state={state} />
        </div>

        {!data && <Alert>Nie udało się wczytać klientów. Spróbuj ponownie.</Alert>}
        {data?.similar && data.total > 0 && (
          <p className="text-ink-soft">Nikt nie pasuje dokładnie do „{state.q}”. Oto najbardziej podobne konta:</p>
        )}
        {data && data.total === 0 && (
          <div className="flex flex-col items-start gap-4 border-t border-line py-10">
            <p className="text-lg font-bold">
              {filtered ? "Nikt nie pasuje do tych warunków" : "Nie ma jeszcze klientów"}
            </p>
            {filtered && (
              <ButtonLink href="/admin/klienci" variant="plain" size="sm">
                Wyczyść wszystko
              </ButtonLink>
            )}
          </div>
        )}
        {data && data.total > 0 && <ClientTable data={data} state={state} />}

        {pages > 1 && (
          <nav aria-label="Strony" className="flex items-center justify-between gap-4 text-sm">
            <p className="text-dim">
              Strona {state.strona} z {pages}
            </p>
            <div className="flex gap-2">
              {state.strona > 1 && (
                <ButtonLink href={listHref(state, { strona: state.strona - 1 })} variant="plain" size="sm">
                  Poprzednia
                </ButtonLink>
              )}
              {state.strona < pages && (
                <ButtonLink href={listHref(state, { strona: state.strona + 1 })} variant="plain" size="sm">
                  Następna
                </ButtonLink>
              )}
            </div>
          </nav>
        )}
      </div>
      {client && (
        <ClientPanel
          isAdmin={staff === "admin"}
          key={client.id}
          client={client}
          closeHref={listHref(state, { klient: null })}
        />
      )}
    </div>
  );
}

function SortHeader({
  state,
  by,
  className,
  children,
}: {
  state: ListState;
  by: string;
  className?: string;
  children: string;
}) {
  const active = state.sort === by;
  // Pierwsze kliknięcie: nazwy od A, daty od najnowszych. Drugie odwraca.
  const first = by === "name" ? "asc" : "desc";
  const current = state.kierunek === "asc" ? "asc" : "desc";
  const next = active ? (current === "asc" ? "desc" : "asc") : first;
  return (
    <th
      scope="col"
      aria-sort={active ? (current === "asc" ? "ascending" : "descending") : undefined}
      className={cx("py-1 pr-4 font-semibold", className)}
    >
      <Link
        href={listHref(state, { sort: by, kierunek: next })}
        scroll={false}
        className={cx("inline-flex min-h-9 items-center gap-1 hover:text-link", active && "font-bold text-ink")}
      >
        {children}
        {active &&
          (current === "asc" ? (
            <ChevronUp size={16} aria-hidden="true" />
          ) : (
            <ChevronDown size={16} aria-hidden="true" />
          ))}
      </Link>
    </th>
  );
}

/** Kolumny znikają według szerokości tabeli, a nie okna, bo obok może być otwarta karta klienta. */
function ClientTable({ data, state }: { data: ClientList; state: ListState }) {
  return (
    <div className="@container">
      <table className="w-full table-fixed text-left">
        <thead className="border-b border-line text-sm text-dim">
          <tr>
            <SortHeader state={state} by="name">
              Klient
            </SortHeader>
            <th scope="col" className="hidden pr-4 font-semibold @2xl:table-cell">
              E-mail
            </th>
            <th scope="col" className="w-32 pr-4 font-semibold">
              Typ
            </th>
            <th scope="col" className="hidden w-28 pr-4 font-semibold @4xl:table-cell">
              Plan
            </th>
            <SortHeader state={state} by="login" className="hidden w-40 @3xl:table-cell">
              Ostatnie logowanie
            </SortHeader>
            <SortHeader state={state} by="created" className="hidden w-32 @lg:table-cell">
              Dołączył
            </SortHeader>
          </tr>
        </thead>
        <tbody>
          {data.rows.map((c) => (
            <tr
              key={c.id}
              className={cx(
                "relative border-b border-line transition-colors",
                c.id === state.klient ? "bg-lilac" : "hover:bg-mist",
              )}
            >
              <td className="py-2.5 pr-4 pl-2">
                <Link
                  href={listHref(state, { klient: c.id })}
                  scroll={false}
                  aria-current={c.id === state.klient ? "true" : undefined}
                  className="flex min-w-0 items-center gap-3 after:absolute after:inset-0"
                >
                  <Avatar src={c.avatar_url} name={c.name} className="size-9 text-sm" />
                  <span className="min-w-0">
                    <span className="block truncate font-bold">{c.name}</span>
                    <span className="block truncate text-sm text-dim">
                      {[c.handle && `@${c.handle}`, c.city].filter(Boolean).join(", ") || "Nie dokończył rejestracji"}
                    </span>
                  </span>
                </Link>
              </td>
              <td className="hidden truncate pr-4 text-ink-soft @2xl:table-cell">{c.email}</td>
              <td className="pr-4">
                <span className="block font-semibold">{typeLabel(c.type)}</span>
                {c.is_public === false && <span className="block text-sm text-dim">Szkic</span>}
              </td>
              <td className="hidden pr-4 @4xl:table-cell">
                {c.plan === "premium" ? <Badge tone="tag">Premium</Badge> : c.type === "creator" && "Darmowy"}
              </td>
              <td className="hidden pr-4 text-ink-soft @3xl:table-cell">{relativeDay(c.last_login)}</td>
              <td className="hidden pr-2 text-ink-soft @lg:table-cell">{relativeDay(c.created_at)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
