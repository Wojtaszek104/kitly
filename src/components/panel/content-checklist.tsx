import { Check } from "lucide-react";
import Link from "next/link";
import type { KitData } from "@/components/kit/kit-card";
import { Card } from "@/components/ui/card";
import { CardTitle } from "@/components/ui/heading";
import { cx } from "@/lib/cx";

/** Co jest już w profilu. W podglądzie obsługi (editable=false) bez linków do edytora. */
export function ContentChecklist({ kit, editable = true }: { kit: KitData; editable?: boolean }) {
  const todo = [
    { done: Boolean(kit.avatarUrl), label: "Zdjęcie", step: 1 },
    { done: Boolean(kit.bio), label: "Bio", step: 1 },
    { done: kit.accounts.length > 0, label: "Statystyki platform", step: 2 },
    { done: kit.offers.length > 0, label: "Oferta z cenami", step: 3 },
    { done: kit.portfolio.length > 0, label: "Portfolio", step: 4 },
  ];
  const row = "flex min-h-14 items-center gap-3 font-bold";

  return (
    <Card className="rise">
      <div className="flex items-baseline justify-between gap-4">
        <CardTitle>Zawartość</CardTitle>
        <p className="text-sm text-dim">
          {todo.filter((t) => t.done).length} z {todo.length} gotowe
        </p>
      </div>
      <ul>
        {todo.map((t) => {
          const content = (
            <>
              <span
                aria-hidden="true"
                className={cx(
                  "flex size-6 shrink-0 items-center justify-center rounded-full",
                  t.done ? "bg-violet text-white" : "border-2 border-edge",
                )}
              >
                {t.done && <Check size={14} strokeWidth={3} />}
              </span>
              {t.label}
              {!t.done && <span className="sr-only"> (do uzupełnienia)</span>}
              {editable && <span className="ml-auto text-sm text-violet">{t.done ? "Edytuj" : "Uzupełnij"}</span>}
            </>
          );
          return (
            <li key={t.label} className="border-b border-line last:border-0">
              {editable ? (
                <Link href={`/app/edytor?krok=${t.step}`} className={cx(row, "transition-colors hover:text-violet")}>
                  {content}
                </Link>
              ) : (
                <p className={row}>{content}</p>
              )}
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
