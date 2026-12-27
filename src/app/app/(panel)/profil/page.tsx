import { Check } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { KitCard } from "@/components/kit/kit-card";
import { CopyLink } from "@/components/panel/copy-link";
import { PublishForm } from "@/components/panel/publish-form";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { CardTitle, PageTitle } from "@/components/ui/heading";
import { cx } from "@/lib/cx";
import { KIT_SELECT, toKitData } from "@/lib/kit-data";
import { requireProfile } from "@/lib/session";

export const instant = false;
export const metadata: Metadata = { title: "Profil – kitly" };

export default async function ProfilePage({ searchParams }: PageProps<"/app/profil">) {
  const { opublikowano } = await searchParams;
  const { supabase, user, profile } = await requireProfile();
  const { data } = await supabase.from("profiles").select(KIT_SELECT).eq("id", user.id).single();
  if (!data) throw new Error("Nie udało się wczytać profilu.");
  const kit = toKitData(data);

  const path = `/@${profile.handle}`;
  const todo = [
    { done: Boolean(kit.avatarUrl), label: "Zdjęcie", step: 1 },
    { done: Boolean(kit.bio), label: "Bio", step: 1 },
    { done: kit.accounts.length > 0, label: "Statystyki platform", step: 2 },
    { done: kit.offers.length > 0, label: "Oferta z cenami", step: 3 },
    { done: kit.portfolio.length > 0, label: "Portfolio", step: 4 },
  ];

  return (
    <div className="flex flex-col gap-8">
      <PageTitle>Profil</PageTitle>
      {opublikowano && profile.is_public && (
        <Alert tone="notice" className="text-lg">
          Profil jest już w sieci. Skopiuj link i wklej go do bio.
        </Alert>
      )}
      <div className="grid gap-8 xl:grid-cols-[1.3fr_1fr] xl:gap-12">
        <div className="flex min-w-0 flex-col gap-5">
          <Card className="rise">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="min-w-0 font-display text-2xl font-extrabold tracking-tight break-words">kitly.pl{path}</p>
              <Badge tone={profile.is_public ? "leaf" : "lilac"}>{profile.is_public ? "Opublikowany" : "Szkic"}</Badge>
            </div>
            <div className="flex flex-wrap gap-3">
              {profile.is_public && <CopyLink path={path} />}
              <ButtonLink href={path} variant="plain">
                {profile.is_public ? "Zobacz profil" : "Podgląd"}
              </ButtonLink>
            </div>
            <PublishForm isPublic={profile.is_public} contactEmail={profile.contact_email ?? user.email ?? ""} />
          </Card>

          <Card className="rise">
            <div className="flex items-baseline justify-between gap-4">
              <CardTitle>Zawartość</CardTitle>
              <p className="text-sm text-dim">
                {todo.filter((t) => t.done).length} z {todo.length} gotowe
              </p>
            </div>
            <ul>
              {todo.map((t) => (
                <li key={t.label} className="border-b border-line last:border-0">
                  <Link
                    href={`/app/edytor?krok=${t.step}`}
                    className="flex min-h-14 items-center gap-3 font-bold transition-colors hover:text-violet"
                  >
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
                    <span className="ml-auto text-sm text-violet">{t.done ? "Edytuj" : "Uzupełnij"}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </Card>
        </div>
        <aside className="mx-auto w-full max-w-sm xl:sticky xl:top-12 xl:h-fit" aria-label="Skrót profilu">
          <KitCard kit={kit} hints />
        </aside>
      </div>
    </div>
  );
}
