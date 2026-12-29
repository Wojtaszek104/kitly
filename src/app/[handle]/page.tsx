import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { ContactForm } from "@/components/profile/contact-form";
import { ProfileTemplate } from "@/components/profile/templates";
import { handleSchema } from "@/lib/handle";
import { loadProfile } from "@/lib/profile";
import { ViewCounter } from "./view-counter";

export const instant = false;

const load = cache(async (param: string) => {
  const raw = decodeURIComponent(param);
  if (!raw.startsWith("@")) return null;
  const handle = handleSchema.safeParse(raw.slice(1));
  return handle.success ? loadProfile(handle.data) : null;
});

export async function generateMetadata({ params }: PageProps<"/[handle]">): Promise<Metadata> {
  const profile = await load((await params).handle);
  if (!profile) return { title: "Nie znaleziono profilu – briefkit" };
  const { view, isPublic } = profile;
  const title = `${view.name} – media kit`;
  const description = view.bio || `Statystyki, oferta i portfolio: ${view.name}.`;
  return {
    title,
    description,
    robots: isPublic ? undefined : { index: false },
    openGraph: { title, description, images: view.avatarUrl ? [view.avatarUrl] : undefined },
  };
}

export default async function PublicProfile({ params }: PageProps<"/[handle]">) {
  const profile = await load((await params).handle);
  if (!profile) notFound();
  const { view, isPublic, kitId, template, layout } = profile;

  return (
    <main className="min-h-dvh bg-surface">
      {!isPublic && (
        <p className="bg-tag text-on-tag px-5 py-3 text-center text-sm font-bold">
          To podgląd. Profil widzisz tylko Ty.{" "}
          <Link href="/app/profil" className="underline">
            Wróć do panelu
          </Link>
        </p>
      )}
      {isPublic && kitId && <ViewCounter kitId={kitId} />}
      <ProfileTemplate
        template={template}
        layout={layout}
        p={view}
        contact={
          <ContactForm
            handle={view.handle}
            name={view.name}
            email={view.email}
            offers={view.offers}
            disabled={!isPublic}
          />
        }
      />
    </main>
  );
}
