import { initialsOf } from "@/lib/format";
import { PriceTag } from "@/components/price-tag";

export type KitData = {
  name: string;
  handle: string;
  place: string;
  bio: string;
  categories: string[];
  avatarUrl: string;
  accounts: { label: string; stats: [string, string][] }[];
  offers: { id: string; title: string; price: string }[];
  portfolio: { id: string; image: string | null; title: string }[];
};

function Missing({ children }: { children: string }) {
  return (
    <p className="rounded-2xl border border-dashed border-line px-4 py-4 text-center text-sm text-dim">{children}</p>
  );
}

export function KitIdentity({ kit }: { kit: KitData }) {
  return (
    <div className="flex items-center gap-4">
      {kit.avatarUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={kit.avatarUrl} alt="" className="size-16 shrink-0 rounded-full object-cover" />
      ) : (
        <div className="flex size-16 shrink-0 items-center justify-center rounded-full bg-violet font-(family-name:--font-display) text-2xl font-bold text-white">
          {initialsOf(kit.name) || "?"}
        </div>
      )}
      <div className="min-w-0">
        <p className="font-(family-name:--font-display) text-xl leading-tight font-bold break-words">
          {kit.name || "Twoje imię"}
        </p>
        <p className="text-sm break-words text-dim">
          @{kit.handle}
          {kit.place && `, ${kit.place}`}
        </p>
      </div>
    </div>
  );
}

export function KitAbout({ kit }: { kit: KitData }) {
  return (
    <>
      {kit.bio && <p className="text-sm break-words whitespace-pre-line text-ink-soft">{kit.bio}</p>}
      {kit.categories.length > 0 && (
        <ul className="flex flex-wrap gap-1.5">
          {kit.categories.map((c) => (
            <li key={c} className="part-in rounded-full bg-lilac px-2.5 py-1 text-xs font-semibold text-violet-deep">
              {c}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

export function KitStats({ kit }: { kit: KitData }) {
  return (
    <div className="flex flex-col gap-2">
      {kit.accounts.map((a) => (
        <div key={a.label} className="part-in rounded-2xl bg-mist p-3.5">
          <p className="text-xs font-semibold text-dim">{a.label}</p>
          <dl className="mt-1.5 flex flex-wrap justify-between gap-x-3 gap-y-2">
            {a.stats.map(([k, v]) => (
              <div key={k} className="flex flex-col-reverse justify-end">
                <dt className="text-xs text-dim">{k}</dt>
                <dd className="font-(family-name:--font-display) text-lg leading-tight font-bold">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
      ))}
    </div>
  );
}

export function KitOffers({ kit }: { kit: KitData }) {
  return (
    <ul className="divide-y divide-line">
      {kit.offers.map((o) => (
        <li key={o.id} className="part-in flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0">
          <span className="min-w-0 text-sm font-semibold break-words">{o.title || "Nazwa pakietu"}</span>
          <PriceTag className="shrink-0 text-sm">{o.price}</PriceTag>
        </li>
      ))}
    </ul>
  );
}

export function KitPortfolio({ kit }: { kit: KitData }) {
  return (
    <ul className="grid grid-cols-3 gap-2">
      {kit.portfolio.slice(0, 6).map((p, i) => (
        <li key={p.id} className="part-in">
          {p.image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={p.image} alt={p.title} className="aspect-[4/5] w-full rounded-xl object-cover" />
          ) : (
            <span
              className={`flex aspect-[4/5] w-full items-end rounded-xl p-2 text-xs leading-tight font-semibold break-words ${
                ["bg-lilac", "bg-tag", "bg-leaf"][i % 3]
              }`}
            >
              {p.title || "Rolka"}
            </span>
          )}
        </li>
      ))}
    </ul>
  );
}

/** Miniatura profilu: na stronie głównej, w kreatorze i w panelu. */
export function KitCard({ kit, hints = false }: { kit: KitData; hints?: boolean }) {
  return (
    <div className="flex flex-col gap-4 rounded-[2rem] border border-line bg-white p-5 text-ink shadow-[0_32px_64px_-32px_rgb(33_18_63/0.35)]">
      <KitIdentity kit={kit} />
      <KitAbout kit={kit} />
      {kit.accounts.length > 0 ? <KitStats kit={kit} /> : hints && <Missing>Tu pojawią się Twoje statystyki</Missing>}
      {kit.offers.length > 0 ? <KitOffers kit={kit} /> : hints && <Missing>Tu pojawi się oferta z cenami</Missing>}
      {kit.portfolio.length > 0 ? <KitPortfolio kit={kit} /> : hints && <Missing>Tu pojawi się portfolio</Missing>}
      <div aria-hidden="true" className="flex h-11 items-center justify-center rounded-xl bg-violet text-sm font-semibold text-white">
        Napisz do mnie
      </div>
    </div>
  );
}
