import type { Metadata } from "next";
import { KitCard } from "@/components/kit/kit-card";
import { ContentChecklist } from "@/components/panel/content-checklist";
import { CopyLink } from "@/components/panel/copy-link";
import { ProfileStatus } from "@/components/panel/profile-status";
import { PublishForm } from "@/components/panel/publish-form";
import { Alert } from "@/components/ui/alert";
import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { PageTitle } from "@/components/ui/heading";
import { KIT_SELECT, toKitData } from "@/lib/kit-data";
import { requireProfile } from "@/lib/session";

export const instant = false;
export const metadata: Metadata = { title: "Profil – briefkit" };

export default async function ProfilePage({ searchParams }: PageProps<"/app/profil">) {
  const { opublikowano } = await searchParams;
  const { supabase, user, profile } = await requireProfile();
  const { data } = await supabase.from("profiles").select(KIT_SELECT).eq("id", user.id).single();
  if (!data) throw new Error("Nie udało się wczytać profilu.");
  const kit = toKitData(data);

  const path = `/@${profile.handle}`;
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
            <ProfileStatus handle={profile.handle} isPublic={profile.is_public} />
            <div className="flex flex-wrap gap-3">
              {profile.is_public && <CopyLink path={path} />}
              <ButtonLink href={path} variant="plain">
                {profile.is_public ? "Zobacz profil" : "Podgląd"}
              </ButtonLink>
            </div>
            <PublishForm isPublic={profile.is_public} contactEmail={profile.contact_email ?? user.email ?? ""} />
          </Card>

          <ContentChecklist kit={kit} />
        </div>
        <aside className="mx-auto w-full max-w-sm xl:sticky xl:top-12 xl:h-fit" aria-label="Skrót profilu">
          <KitCard kit={kit} hints />
        </aside>
      </div>
    </div>
  );
}
