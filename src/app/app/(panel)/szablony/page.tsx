import type { Metadata } from "next";
import { TemplatePicker } from "@/components/panel/template-picker";
import { TemplateThumb } from "@/components/panel/template-thumb";
import { PageTitle } from "@/components/ui/heading";
import { loadProfile } from "@/lib/profile";
import { requireProfile } from "@/lib/session";
import { TEMPLATES } from "@/lib/templates";

export const instant = false;
export const metadata: Metadata = { title: "Szablony – kitly" };

export default async function TemplatesPage() {
  const { profile } = await requireProfile();
  const loaded = await loadProfile(profile.handle);
  if (!loaded) throw new Error("Nie udało się wczytać profilu.");

  return (
    <div className="flex flex-col gap-8">
      <PageTitle hint="Miniatury pokazują Twoje prawdziwe dane. Zmiana od razu działa na profilu.">Szablony</PageTitle>
      <TemplatePicker
        current={loaded.template}
        path={`/@${profile.handle}`}
        items={TEMPLATES.map((t) => ({ ...t, thumb: <TemplateThumb template={t.id} view={loaded.view} /> }))}
      />
    </div>
  );
}
