import { dateLabel, itemLabel, type CollaborationItem } from "@/lib/collaborations";
import { compactNumber } from "@/lib/format";

export function ItemResult({ item: i }: { item: CollaborationItem }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1">
      <div className="min-w-0">
        <p className="font-bold">{itemLabel(i.kind)}</p>
        {i.url ? (
          <a href={i.url} target="_blank" rel="noopener noreferrer" className="font-bold text-violet hover:underline">
            Otwórz publikację
          </a>
        ) : (
          <p className="text-dim">{i.views === null ? "Jeszcze nieopublikowane" : "Bez linku"}</p>
        )}
      </div>
      {i.views !== null && (
        <p className="text-right">
          <span className="block font-display text-2xl leading-tight font-black">{compactNumber(i.views)}</span>
          <span className="text-sm text-dim">wyświetleń{i.updated_at && `, stan na ${dateLabel(i.updated_at)}`}</span>
        </p>
      )}
    </div>
  );
}
