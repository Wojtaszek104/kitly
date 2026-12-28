import { PriceTag } from "@/components/brand/price-tag";
import { Badge } from "@/components/ui/badge";
import { cx } from "@/lib/cx";
import type { ProfileView } from "@/lib/profile";

// Klocki, z których składają się szablony. Warianty @3xl działają od szerokości profilu,
// a nie okna, dzięki czemu ta sama treść dobrze wygląda też w miniaturze.

export function SectionTitle({ children }: { children: React.ReactNode }) {
  return <h2 className="font-display text-3xl font-extrabold tracking-tight">{children}</h2>;
}

export function Categories({ items, className }: { items: string[]; className?: string }) {
  if (items.length === 0) return null;
  return (
    <ul className={cx("flex flex-wrap gap-2", className)}>
      {items.map((c) => (
        <li key={c}>
          <Badge tone="white">{c}</Badge>
        </li>
      ))}
    </ul>
  );
}

export function Accounts({ items }: { items: ProfileView["accounts"] }) {
  return items.map((a) => (
    <article key={a.id} className="scroll-in flex flex-col gap-4 border-t-2 border-ink pt-4">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4">
        <h3 className="text-lg font-bold">{a.label}</h3>
        {a.url && (
          <a href={a.url} target="_blank" rel="noopener noreferrer" className="font-bold text-link hover:underline">
            @{a.username}
          </a>
        )}
      </div>
      <Stats stats={a.stats} />
      {a.audience && <p className="text-ink-soft">Odbiorcy: {a.audience}</p>}
      {a.asOf && <p className="text-sm text-dim">Dane podane przez twórcę, stan na {a.asOf}</p>}
    </article>
  ));
}

export function Stats({ stats, big = false }: { stats: [string, string][]; big?: boolean }) {
  return (
    <dl className="flex flex-wrap gap-x-10 gap-y-4">
      {stats.map(([k, v]) => (
        <div key={k} className="flex flex-col-reverse justify-end">
          <dt className={big ? "font-semibold" : "text-sm text-dim"}>{k}</dt>
          <dd
            className={cx(
              "font-display font-extrabold tracking-tight",
              big ? "text-4xl @3xl:text-6xl" : "text-3xl @3xl:text-4xl",
            )}
          >
            {v}
          </dd>
        </div>
      ))}
    </dl>
  );
}

export function Offers({ items }: { items: ProfileView["offers"] }) {
  return (
    <ul className="border-t border-line">
      {items.map((o) => (
        <li key={o.id} className="scroll-in flex items-center justify-between gap-5 border-b border-line py-5">
          <div className="min-w-0">
            <p className="text-lg font-bold break-words">{o.title}</p>
            {o.description && <p className="break-words text-ink-soft">{o.description}</p>}
          </div>
          <PriceTag className="shrink-0 text-base @3xl:text-xl">{o.price}</PriceTag>
        </li>
      ))}
    </ul>
  );
}

const COLUMNS = { "2": "", "3": "@xl:grid-cols-3", "4": "@xl:grid-cols-3 @3xl:grid-cols-4" };

export function Portfolio({
  items,
  columns = "3",
}: {
  items: ProfileView["portfolio"];
  columns?: keyof typeof COLUMNS;
}) {
  return (
    <ul className={cx("grid grid-cols-2 gap-x-4 gap-y-6", COLUMNS[columns])}>
      {items.map((i) => (
        <li key={i.id} className="scroll-in">
          {i.kind === "image" ? (
            <figure>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={i.url} alt={i.title} loading="lazy" className="aspect-[4/5] w-full rounded-2xl object-cover" />
              {i.title && <figcaption className="mt-2 font-bold break-words">{i.title}</figcaption>}
            </figure>
          ) : (
            <a
              href={i.url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex aspect-[4/5] flex-col justify-between gap-3 rounded-2xl bg-violet p-4 text-on-violet transition-colors duration-200 hover:bg-violet-deep"
            >
              <svg width="36" height="36" viewBox="0 0 36 36" aria-hidden="true">
                <circle cx="18" cy="18" r="18" fill="var(--color-tag)" />
                <path d="M14 11.5v13l10.5-6.5z" fill="var(--color-on-tag)" />
              </svg>
              <span className="font-bold break-words">{i.title || "Zobacz publikację"}</span>
            </a>
          )}
        </li>
      ))}
    </ul>
  );
}
