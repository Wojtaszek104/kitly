import Link from "next/link";
import { priceLabel, summarize, type Collaboration } from "@/lib/collaborations";
import { cx } from "@/lib/cx";
import { compactNumber } from "@/lib/format";
import { StatusBadge, type Side } from "./status-badge";

const row = "grid gap-x-6 gap-y-3 px-5 py-5 sm:px-6 md:grid-cols-[minmax(0,1fr)_8rem_8rem_10rem] md:items-center";

export function CollaborationRow({
  item: c,
  side,
  linked = true,
}: {
  item: Collaboration;
  side: Side;
  linked?: boolean;
}) {
  const s = summarize([c]);
  const started = c.status === "active" || c.status === "done";
  const content = (
    <>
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
    </>
  );
  return (
    <li className="border-b border-line last:border-0">
      {linked ? (
        <Link href={`/app/wspolprace/${c.id}`} className={cx(row, "-outline-offset-4 transition-colors hover:bg-mist")}>
          {content}
        </Link>
      ) : (
        <div className={row}>{content}</div>
      )}
    </li>
  );
}
