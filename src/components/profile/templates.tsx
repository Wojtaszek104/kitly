import { ThemeToggle } from "@/components/theme/theme-toggle";
import { Logo } from "@/components/brand/logo";
import { CustomPage } from "@/components/builder/custom-page";
import { Avatar } from "@/components/ui/avatar";
import type { ProfileView } from "@/lib/profile";
import type { Layout } from "@/lib/builder/schema";
import { CUSTOM, type TemplateId } from "@/lib/templates";
import { Accounts, Categories, Offers, Portfolio, SectionTitle, Stats } from "./sections";

type Props = { p: ProfileView; contact: React.ReactNode };

const cta =
  "inline-flex min-h-12 items-center justify-center rounded-xl px-6 font-bold transition-[background-color,transform] duration-200 active:scale-[0.98]";

const Name = ({ children, className }: { children: string; className: string }) => (
  <h1 className={`font-display font-black tracking-[-0.035em] break-words ${className}`}>{children}</h1>
);

function Section({ title, show, children }: { title: string; show: boolean; children: React.ReactNode }) {
  if (!show) return null;
  return (
    <section className="flex flex-col gap-6">
      <SectionTitle>{title}</SectionTitle>
      {children}
    </section>
  );
}

function Footer() {
  return (
    <footer className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-line pt-8 text-ink-soft">
      <Logo />
      <span>Profil dla marek, za darmo</span>
      <ThemeToggle className="ml-auto" />
    </footer>
  );
}

function CardTemplate({ p, contact }: Props) {
  return (
    <div className="mx-auto grid w-full max-w-6xl @4xl:grid-cols-[0.8fr_1.2fr] @4xl:gap-16 @4xl:px-5">
      <header className="bg-lilac px-5 pt-10 pb-9 @4xl:sticky @4xl:top-6 @4xl:my-6 @4xl:h-fit @4xl:rounded-[2rem] @4xl:p-9">
        <div className="rise mx-auto flex max-w-xl flex-col gap-5">
          <Avatar src={p.avatarUrl} name={p.name} className="size-32 text-5xl @4xl:size-44" />
          <div>
            <Name className="text-5xl leading-none">{p.name}</Name>
            {p.place && <p className="mt-2 text-ink-soft">{p.place}</p>}
          </div>
          {p.bio && <p className="text-lg break-words whitespace-pre-line">{p.bio}</p>}
          <Categories items={p.categories} />
          <a href="#kontakt" className={`${cta} mt-1 bg-violet text-white hover:bg-violet-deep`}>
            Napisz do mnie
          </a>
        </div>
      </header>
      <div className="mx-auto flex w-full max-w-xl min-w-0 flex-col gap-14 px-5 py-12 @4xl:max-w-none @4xl:px-0 @4xl:py-16">
        <Section title="Statystyki" show={p.accounts.length > 0}>
          <Accounts items={p.accounts} />
        </Section>
        <Section title="Oferta" show={p.offers.length > 0}>
          <Offers items={p.offers} />
        </Section>
        <Section title="Portfolio" show={p.portfolio.length > 0}>
          <Portfolio items={p.portfolio} />
        </Section>
        {contact}
        <Footer />
      </div>
    </div>
  );
}

function MinimalTemplate({ p, contact }: Props) {
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-14 px-5 py-14 @3xl:py-20">
      <header className="rise flex flex-col gap-5">
        <div className="flex items-center gap-5">
          <Avatar src={p.avatarUrl} name={p.name} className="size-20 text-3xl" />
          <div className="min-w-0">
            <Name className="text-3xl leading-tight @xl:text-4xl">{p.name}</Name>
            {p.place && <p className="text-dim">{p.place}</p>}
          </div>
        </div>
        {p.bio && <p className="text-xl break-words whitespace-pre-line">{p.bio}</p>}
        {p.categories.length > 0 && <p className="text-dim">{p.categories.join(", ")}</p>}
        <a href="#kontakt" className={`${cta} self-start border-2 border-ink hover:bg-ink hover:text-surface`}>
          Napisz do mnie
        </a>
      </header>
      <Section title="Statystyki" show={p.accounts.length > 0}>
        <Accounts items={p.accounts} />
      </Section>
      <Section title="Oferta" show={p.offers.length > 0}>
        <Offers items={p.offers} />
      </Section>
      <Section title="Portfolio" show={p.portfolio.length > 0}>
        <Portfolio items={p.portfolio} />
      </Section>
      {contact}
      <Footer />
    </div>
  );
}

function BoldTemplate({ p, contact }: Props) {
  const wrap = "mx-auto w-full max-w-6xl px-5";
  return (
    <>
      <header className="bg-night text-white">
        <div
          className={`${wrap} rise flex flex-col-reverse gap-8 py-12 @3xl:flex-row @3xl:items-center @3xl:justify-between @3xl:py-20`}
        >
          <div className="flex min-w-0 flex-col gap-5">
            <Name className="text-6xl leading-[0.92] @3xl:text-8xl">{p.name}</Name>
            {p.place && <p className="text-on-night">{p.place}</p>}
            {p.bio && <p className="max-w-xl text-xl break-words whitespace-pre-line">{p.bio}</p>}
            <Categories items={p.categories} />
            <a href="#kontakt" className={`${cta} mt-2 self-start bg-tag text-on-tag hover:bg-white`}>
              Napisz do mnie
            </a>
          </div>
          <Avatar src={p.avatarUrl} name={p.name} className="size-32 text-5xl @3xl:size-64 @3xl:text-8xl" />
        </div>
      </header>
      {p.accounts.length > 0 && (
        <section aria-label="Statystyki" className="bg-tag text-on-tag">
          <div className={`${wrap} flex flex-col gap-10 py-10 @3xl:py-14`}>
            {p.accounts.map((a) => (
              <div key={a.id} className="scroll-in flex flex-col gap-3">
                <h2 className="text-xl font-extrabold">
                  {a.url ? (
                    <a href={a.url} target="_blank" rel="noopener noreferrer" className="hover:underline">
                      {a.label} @{a.username}
                    </a>
                  ) : (
                    a.label
                  )}
                </h2>
                <Stats stats={a.stats} big />
                {a.audience && <p className="font-semibold">Odbiorcy: {a.audience}</p>}
                {a.asOf && <p className="text-sm">Dane podane przez twórcę, stan na {a.asOf}</p>}
              </div>
            ))}
          </div>
        </section>
      )}
      <div className={`${wrap} flex flex-col gap-16 py-14 @3xl:py-20`}>
        <Section title="Oferta" show={p.offers.length > 0}>
          <Offers items={p.offers} />
        </Section>
        <Section title="Portfolio" show={p.portfolio.length > 0}>
          <Portfolio items={p.portfolio} columns="4" />
        </Section>
        {contact}
        <Footer />
      </div>
    </>
  );
}

const REGISTRY: Record<TemplateId, (props: Props) => React.ReactNode> = {
  karta: CardTemplate,
  minimal: MinimalTemplate,
  kolumna: BoldTemplate,
};

/** Nowy szablon = wpis w lib/templates.ts, komponent tutaj i wartość w CHECK w bazie. */
export function ProfileTemplate({
  template,
  layout,
  ...props
}: Props & { template: TemplateId | typeof CUSTOM; layout?: Layout | null }) {
  if (template === CUSTOM && layout) return <CustomPage layout={layout} {...props} />;
  const Template = REGISTRY[template === CUSTOM ? "karta" : template];
  return (
    <div className="@container bg-surface text-ink">
      <Template {...props} />
    </div>
  );
}
