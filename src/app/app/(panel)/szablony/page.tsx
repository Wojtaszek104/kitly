import type { Metadata } from "next";
import { CustomCard } from "@/components/panel/custom-card";
import { TemplatePicker } from "@/components/panel/template-picker";
import { TemplateThumb } from "@/components/panel/template-thumb";
import { PageTitle } from "@/components/ui/heading";
import { loadLayout, loadProfile } from "@/lib/profile";
import { requireProfile } from "@/lib/session";
import { CUSTOM, TEMPLATES } from "@/lib/templates";

export const instant = false;
export const metadata: Metadata = { title: "Szablony – briefkit" };

export default async function TemplatesPage() {
  const { profile } = await requireProfile();
  const loaded = await loadProfile(profile.handle);
  if (!loaded) throw new Error("Nie udało się wczytać profilu.");
  const layout = loaded.kitId ? await loadLayout(loaded.kitId) : null;

  return (
    <div className="flex flex-col gap-8">
      <PageTitle hint="Miniatury pokazują Twoje prawdziwe dane. Zmiana od razu działa na profilu.">Szablony</PageTitle>
      <CustomCard
        premium={loaded.premium}
        live={loaded.template === CUSTOM}
        path={`/@${profile.handle}`}
        thumb={layout && <TemplateThumb template={CUSTOM} layout={layout} view={loaded.view} />}
      />
      <TemplatePicker
        current={loaded.template}
        path={`/@${profile.handle}`}
        items={TEMPLATES.map((t) => ({ ...t, thumb: <TemplateThumb template={t.id} view={loaded.view} /> }))}
      />
    </div>
  );
}
