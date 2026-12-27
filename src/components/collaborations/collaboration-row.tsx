import Link from "next/link";
import { priceLabel, summarize, type Collaboration } from "@/lib/collaborations";
import { compactNumber } from "@/lib/format";
import { StatusBadge, type Side } from "./status-badge";

export function CollaborationRow({ item: c, side }: { item: Collaboration; side: Side }) {
  const s = summarize([c]);
  const started = c.status === "active" || c.status === "done";
  return (
    <li className="border-b border-line last:border-0">
      <Link
        href={`/app/wspolprace/${c.id}`}
        className="grid gap-x-6 gap-y-3 px-5 py-5 -outline-offset-4 transition-colors hover:bg-mist sm:px-6 md:grid-cols-[minmax(0,1fr)_8rem_8rem_10rem] md:items-center"
      >
        <span className="min-w-0">
          <span className="block text-lg font-bold break-words">{c.title}</span>
          <span className="block text-ink-soft break-words">
            {side === "company" ? `${c.creator_name}, @${c.creator_handle}` : c.company_name}
            {c.client_name && `, klient: ${c.client_name}`}
          </span>
        </span>
        <span className="font-bold tabular-nums">{priceLabel(c.price_pln)}</span>
        <span className="text-sm text-ink-soft">
          {started ? (
            <>
              <span className="block font-bold text-ink">
                {s.views ? `${compactNumber(s.views)} wyśw.` : "Bez wyników"}
              </span>
              {s.published} z {s.total} gotowe
            </>
          ) : (
            `Publikacje: ${c.collaboration_items.length}`
          )}
        </span>
        <span className="md:text-right">
          <StatusBadge status={c.status} side={side} />
        </span>
      </Link>
    </li>
  );
}
