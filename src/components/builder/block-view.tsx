import { ArrowUpRight, ImageIcon } from "lucide-react";
import { PriceTag } from "@/components/brand/price-tag";
import { Accounts, Offers, Portfolio, SectionTitle, Stats } from "@/components/profile/sections";
import { Avatar } from "@/components/ui/avatar";
import type { Block, BlockProps } from "@/lib/builder/schema";
import { cx } from "@/lib/cx";
import type { ProfileView } from "@/lib/profile";

export type PageData = {
  p: ProfileView;
  contact: React.ReactNode;
  /** W konfiguratorze puste sekcje pokazują podpowiedź. Na profilu po prostu ich nie ma. */
  editing: boolean;
  hasContact: boolean;
};

type ViewProps<T extends keyof BlockProps> = { props: BlockProps[T]; center: boolean; data: PageData };

const TEXT_SIZE = { m: "text-lg", l: "text-xl @3xl:text-2xl", xl: "text-2xl @3xl:text-4xl font-semibold leading-snug" };
const TITLE_SIZE = { m: "text-3xl", l: "text-4xl @3xl:text-5xl", xl: "text-5xl @3xl:text-7xl" };
const NAME_SIZE = { m: "text-3xl @xl:text-4xl", l: "text-5xl", xl: "text-6xl @3xl:text-8xl" };
const PHOTO_SIZE = {
  s: "size-20 text-3xl",
  m: "size-32 text-5xl @3xl:size-44",
  l: "size-40 text-6xl @3xl:size-64 @3xl:text-8xl",
};

const action = (variant: "fill" | "outline") =>
  cx(
    "inline-flex min-h-12 max-w-full items-center justify-center gap-2 rounded-xl px-6 py-2 text-center font-bold break-words transition-[background-color,transform] duration-200 active:scale-[0.98]",
    variant === "fill"
      ? "bg-violet text-on-violet hover:bg-violet-deep"
      : "border-2 border-ink text-ink hover:bg-ink hover:text-surface",
  );

const Title = ({ children }: { children: string }) =>
  children.trim() ? <SectionTitle>{children}</SectionTitle> : null;

function Hint({ children }: { children: React.ReactNode }) {
  return (
    <p className="rounded-xl border border-dashed border-edge px-5 py-8 text-center text-sm font-semibold text-dim">
      {children}
    </p>
  );
}

/** Link z konfiguratora: strony otwierają się w nowej karcie, a adres pocztowy w programie do poczty. */
function Out({ href, className, children }: { href: string; className: string; children: React.ReactNode }) {
  const web = /^https?:/i.test(href);
  return (
    <a href={href} className={className} {...(web && { target: "_blank", rel: "noopener noreferrer nofollow" })}>
      {children}
    </a>
  );
}

function Hero({ props: h, center, data: { p, hasContact, editing } }: ViewProps<"hero">) {
  const side = h.arrange !== "column";
  return (
    <header
      className={cx(
        "flex flex-col gap-6",
        side && "@xl:items-center @xl:gap-8",
        h.arrange === "left" && "@xl:flex-row",
        h.arrange === "right" && "@xl:flex-row-reverse @xl:justify-between",
        center && !side && "items-center text-center",
      )}
    >
      {h.photo && (
        <Avatar
          src={p.avatarUrl}
          name={p.name}
          className={cx(PHOTO_SIZE[h.photoSize], h.shape === "rounded" && "rounded-3xl!")}
        />
      )}
      <div className={cx("flex min-w-0 flex-col items-start gap-4", center && "items-center text-center")}>
        <h1
          className={cx(
            "max-w-full font-display leading-none font-black tracking-tight break-words",
            NAME_SIZE[h.nameSize],
          )}
        >
          {p.name}
        </h1>
        {h.place && p.place && <p className="text-ink-soft">{p.place}</p>}
        {h.bio && p.bio && <p className="max-w-2xl text-lg break-words whitespace-pre-line">{p.bio}</p>}
        {h.categories && p.categories.length > 0 && (
          <ul className={cx("flex flex-wrap gap-2", center && "justify-center")}>
            {p.categories.map((c) => (
              <li key={c} className="rounded-full border border-edge px-3 py-1 text-sm font-bold">
                {c}
              </li>
            ))}
          </ul>
        )}
        {h.button && (hasContact || editing) && (
          <a href="#kontakt" className={cx(action("fill"), "mt-1")}>
            {h.button}
          </a>
        )}
      </div>
    </header>
  );
}

function StatsBlock({ props, data: { p, editing } }: ViewProps<"stats">) {
  if (p.accounts.length === 0) return editing ? <Hint>Tu pojawią się statystyki, gdy dodasz platformy</Hint> : null;
  const accounts = props.audience ? p.accounts : p.accounts.map((a) => ({ ...a, audience: "" }));
  return (
    <>
      <Title>{props.title}</Title>
      {props.variant === "list" ? (
        <Accounts items={accounts} />
      ) : (
        accounts.map((a) => (
          <div key={a.id} className="flex flex-col gap-3">
            <h3 className="text-xl font-extrabold">
              {a.label} @{a.username}
            </h3>
            <Stats stats={a.stats} big />
            {a.audience && <p className="font-semibold">Odbiorcy: {a.audience}</p>}
            {a.asOf && <p className="text-sm">Dane podane przez twórcę, stan na {a.asOf}</p>}
          </div>
        ))
      )}
    </>
  );
}

function OffersBlock({ props, data: { p, editing } }: ViewProps<"offers">) {
  if (p.offers.length === 0) return editing ? <Hint>Tu pojawi się oferta, gdy dodasz pakiety</Hint> : null;
  return (
    <>
      <Title>{props.title}</Title>
      {props.variant === "list" ? (
        <Offers items={p.offers} />
      ) : (
        <ul className="grid gap-4 @xl:grid-cols-2 @4xl:grid-cols-3">
          {p.offers.map((o) => (
            <li
              key={o.id}
              className="flex min-w-0 flex-col items-start gap-3 rounded-2xl border border-line p-5 text-left"
            >
              <PriceTag className="text-lg">{o.price}</PriceTag>
              <p className="max-w-full text-lg font-bold break-words">{o.title}</p>
              {o.description && <p className="max-w-full break-words text-ink-soft">{o.description}</p>}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

function PortfolioBlock({ props, data: { p, editing } }: ViewProps<"portfolio">) {
  if (p.portfolio.length === 0) return editing ? <Hint>Tu pojawi się portfolio, gdy dodasz prace</Hint> : null;
  return (
    <>
      <Title>{props.title}</Title>
      <Portfolio items={p.portfolio} columns={props.columns} />
    </>
  );
}

function TextBlock({ props: t }: ViewProps<"text">) {
  return (
    <div className="flex flex-col gap-4">
      {t.title && (
        <h2 className={cx("font-display leading-tight font-extrabold tracking-tight break-words", TITLE_SIZE[t.size])}>
          {t.title}
        </h2>
      )}
      {t.body && <p className={cx("break-words whitespace-pre-line", TEXT_SIZE[t.size])}>{t.body}</p>}
    </div>
  );
}

function ButtonBlock({ props: b, center, data: { editing } }: ViewProps<"button">) {
  const className = cx(action(b.variant), b.wide ? "w-full" : center ? "self-center" : "self-start");
  if (b.url) {
    return (
      <Out href={b.url} className={className}>
        {b.label}
      </Out>
    );
  }
  return editing ? <span className={cx(className, "opacity-60")}>{b.label || "Przycisk"} (dodaj link)</span> : null;
}

function LinksBlock({ props: l, data: { editing } }: ViewProps<"links">) {
  const items = l.items.filter((i) => i.url && i.label);
  if (items.length === 0) return editing ? <Hint>Dodaj pierwszy link w ustawieniach po prawej</Hint> : null;
  return (
    <>
      <Title>{l.title}</Title>
      <ul className={l.variant === "buttons" ? "flex flex-col gap-3" : "border-t border-line"}>
        {items.map((i, n) => (
          <li key={n} className={l.variant === "list" ? "border-b border-line" : undefined}>
            <Out
              href={i.url}
              className={
                l.variant === "buttons"
                  ? cx(action("fill"), "w-full")
                  : "flex min-h-14 items-center justify-between gap-4 text-left text-lg font-bold hover:text-link"
              }
            >
              <span className="min-w-0 break-words">{i.label}</span>
              {l.variant === "list" && <ArrowUpRight size={20} className="shrink-0" aria-hidden="true" />}
            </Out>
          </li>
        ))}
      </ul>
    </>
  );
}

const RATIO = { auto: "", square: "aspect-square", portrait: "aspect-[4/5]", wide: "aspect-video" };

function ImageBlock({ props: i, data: { editing } }: ViewProps<"image">) {
  if (!i.url) {
    if (!editing) return null;
    return (
      <Hint>
        <ImageIcon size={28} className="mx-auto mb-2" aria-hidden="true" />
        Wgraj zdjęcie w ustawieniach po prawej
      </Hint>
    );
  }
  const image = (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={i.url} alt={i.alt} loading="lazy" className={cx("w-full rounded-2xl object-cover", RATIO[i.ratio])} />
  );
  return i.link ? (
    <Out href={i.link} className="block">
      {image}
    </Out>
  ) : (
    image
  );
}

function QuoteBlock({ props: q }: ViewProps<"quote">) {
  if (!q.body) return null;
  return (
    <figure className="flex flex-col gap-4">
      <blockquote className="font-display text-2xl leading-snug font-bold break-words whitespace-pre-line @3xl:text-3xl">
        „{q.body}”
      </blockquote>
      {q.author && <figcaption className="font-semibold text-ink-soft">{q.author}</figcaption>}
    </figure>
  );
}

function NumbersBlock({ props: n, center }: ViewProps<"numbers">) {
  return (
    <>
      <Title>{n.title}</Title>
      <dl className={cx("flex flex-wrap gap-x-12 gap-y-6", center && "justify-center")}>
        {n.items.map((i, k) => (
          <div key={k} className="flex max-w-full min-w-0 flex-col-reverse justify-end gap-1">
            <dt className="font-semibold break-words">{i.label}</dt>
            <dd className="font-display text-4xl leading-none font-black tracking-tight break-words @3xl:text-6xl">
              {i.value}
            </dd>
          </div>
        ))}
      </dl>
    </>
  );
}

function FaqBlock({ props: f }: ViewProps<"faq">) {
  return (
    <>
      <Title>{f.title}</Title>
      <div className="border-t border-line text-left">
        {f.items.map((i, k) => (
          <details key={k} className="group border-b border-line">
            <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-3 text-lg font-bold break-words [&::-webkit-details-marker]:hidden">
              <span className="min-w-0">{i.value}</span>
              <span
                aria-hidden="true"
                className="text-2xl leading-none transition-transform duration-200 group-open:rotate-45"
              >
                +
              </span>
            </summary>
            <p className="pb-5 break-words whitespace-pre-line text-ink-soft">{i.label}</p>
          </details>
        ))}
      </div>
    </>
  );
}

/** Nowa sekcja = schemat w lib/builder/schema.ts, wartości startowe w blocks.ts, opis pól w fields.ts i widok tutaj. */
export function BlockView({ block: b, data }: { block: Block; data: PageData }) {
  const shared = { center: b.align === "center", data };
  switch (b.type) {
    case "hero":
      return <Hero props={b.props} {...shared} />;
    case "stats":
      return <StatsBlock props={b.props} {...shared} />;
    case "offers":
      return <OffersBlock props={b.props} {...shared} />;
    case "portfolio":
      return <PortfolioBlock props={b.props} {...shared} />;
    case "contact":
      return data.contact;
    case "text":
      return <TextBlock props={b.props} {...shared} />;
    case "button":
      return <ButtonBlock props={b.props} {...shared} />;
    case "links":
      return <LinksBlock props={b.props} {...shared} />;
    case "image":
      return <ImageBlock props={b.props} {...shared} />;
    case "quote":
      return <QuoteBlock props={b.props} {...shared} />;
    case "numbers":
      return <NumbersBlock props={b.props} {...shared} />;
    case "faq":
      return <FaqBlock props={b.props} {...shared} />;
    case "divider":
      return b.props.line ? <hr className="border-line" /> : <div className="h-2" />;
  }
}
