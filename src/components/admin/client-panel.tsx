import { Check, Minus } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { reasonLabel, relativeDay, typeLabel, type ClientDetails } from "@/lib/admin";
import { dateLabel, priceLabel, STATUS } from "@/lib/collaborations";
import { compactNumber, platformUrl } from "@/lib/format";
import { PLATFORMS } from "@/lib/options";
import { ClientPanelFrame } from "./client-panel-frame";
import { CopyText } from "./copy-text";
import { PlanForm } from "./plan-form";
import { OpenViewForm } from "./open-view-form";

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="border-t border-line py-5">
      <h3 className="mb-3 font-display text-lg font-extrabold">{title}</h3>
      {children}
    </section>
  );
}

function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-1.5">
      <dt className="shrink-0 text-dim">{label}</dt>
      <dd className="min-w-0 text-right font-semibold break-words">{children}</dd>
    </div>
  );
}

export function ClientPanel({
  client: c,
  closeHref,
  isAdmin,
}: {
  client: ClientDetails;
  closeHref: string;
  isAdmin: boolean;
}) {
  const p = c.profile;
  const checks: [string, boolean][] = p
    ? [
        ["Zdjęcie", p.has_photo],
        ["Bio", p.has_bio],
        ["Platformy", p.socials.length > 0],
        ["Oferta", p.offers > 0],
        ["Portfolio", p.portfolio > 0],
      ]
    : [];

  return (
    <ClientPanelFrame closeHref={closeHref} name={c.name}>
      <header className="flex flex-col gap-4 pb-5">
        <div className="flex items-center gap-4 pr-12">
          <Avatar src={c.avatar_url} name={c.name} className="size-14 text-xl" />
          <div className="min-w-0">
            <h2 className="font-display text-2xl leading-tight font-extrabold tracking-tight break-words">{c.name}</h2>
            <p className="text-dim">{c.handle ? `@${c.handle}` : c.city}</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Badge>{typeLabel(c.type)}</Badge>
          {c.is_public !== null && (
            <Badge tone={c.is_public ? "leaf" : "muted"}>{c.is_public ? "Opublikowany" : "Szkic"}</Badge>
          )}
          {c.plan === "premium" && <Badge tone="tag">Premium</Badge>}
        </div>
        <div className="flex flex-wrap gap-2">
          <ButtonLink href={`mailto:${c.email}`} variant="plain" size="sm">
            Napisz maila
          </ButtonLink>
          {c.is_public && (
            <ButtonLink href={`/@${c.handle}`} target="_blank" variant="plain" size="sm">
              Strona publiczna
            </ButtonLink>
          )}
        </div>
        {c.type !== "none" && (
          <OpenViewForm clientId={c.id} start={c.type === "creator" ? "statystyki" : "wspolprace"} />
        )}
      </header>

      <Section title="Dane">
        <dl>
          <Fact label="E-mail do logowania">
            <CopyText text={c.email} />
          </Fact>
          {p?.contact_email && p.contact_email !== c.email && (
            <Fact label="E-mail dla marek">
              <CopyText text={p.contact_email} />
            </Fact>
          )}
          {(c.city || p?.region) && <Fact label="Miejsce">{[c.city, p?.region].filter(Boolean).join(", ")}</Fact>}
          {p && p.categories.length > 0 && <Fact label="Kategorie">{p.categories.join(", ")}</Fact>}
          {p?.premium_until && <Fact label="Premium do">{dateLabel(p.premium_until)}</Fact>}
          <Fact label="Dołączył">{dateLabel(c.created_at)}</Fact>
          <Fact label="Ostatnie logowanie">{relativeDay(c.last_login)}</Fact>
          <Fact label="Id konta">
            <CopyText text={c.id} label={`${c.id.slice(0, 8)}…`} />
          </Fact>
        </dl>
      </Section>

      {p && isAdmin && (
        <Section title="Plan">
          <PlanForm clientId={c.id} premium={c.plan === "premium"} />
        </Section>
      )}

      {p && (
        <Section title="Profil">
          <dl>
            <Fact label="Wejścia, 30 dni">{compactNumber(p.views_30)}</Fact>
            <Fact label="Wiadomości od marek">{p.messages}</Fact>
            {p.socials.map((s) => {
              const url = platformUrl(s.platform, s.username);
              return (
                <Fact
                  key={s.platform + s.username}
                  label={PLATFORMS.find((x) => x.id === s.platform)?.label ?? s.platform}
                >
                  {url ? (
                    <a href={url} target="_blank" rel="noopener noreferrer" className="text-link hover:underline">
                      @{s.username}
                    </a>
                  ) : (
                    s.username
                  )}
                  {s.followers !== null && `, ${compactNumber(s.followers)}`}
                </Fact>
              );
            })}
          </dl>
          <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-sm font-semibold">
            {checks.map(([label, done]) => (
              <li key={label} className={done ? "flex items-center gap-1" : "flex items-center gap-1 text-dim"}>
                {done ? (
                  <Check size={16} strokeWidth={3} className="text-leaf-deep" aria-label="jest" />
                ) : (
                  <Minus size={16} aria-label="brak" />
                )}
                {label}
              </li>
            ))}
          </ul>
        </Section>
      )}

      {c.type !== "none" && (
        <Section title="Współprace">
          {c.collaborations.length === 0 ? (
            <p className="text-dim">Jeszcze żadnej.</p>
          ) : (
            <ul className="flex flex-col gap-3">
              {c.collaborations.map((x) => (
                <li key={x.id} className="flex items-start justify-between gap-3">
                  <span className="min-w-0">
                    <span className="block font-bold break-words">{x.title}</span>
                    <span className="block text-sm break-words text-ink-soft">
                      {p ? x.company_name : `${x.creator_name}, @${x.creator_handle}`}, {priceLabel(x.price_pln)}
                    </span>
                  </span>
                  <Badge tone={STATUS[x.status].tone}>{STATUS[x.status].label}</Badge>
                </li>
              ))}
            </ul>
          )}
        </Section>
      )}

      {c.account_views.length > 0 && (
        <Section title="Ostatnie podglądy konta">
          <ul className="flex flex-col gap-3 text-sm">
            {c.account_views.map((v) => (
              <li key={v.id}>
                <span className="block font-bold">{reasonLabel(v.reason)}</span>
                <span className="block break-words text-ink-soft">
                  {v.staff_email}, {relativeDay(v.created_at)}
                </span>
                {v.note && <span className="block break-words text-ink-soft">{v.note}</span>}
              </li>
            ))}
          </ul>
        </Section>
      )}
    </ClientPanelFrame>
  );
}
