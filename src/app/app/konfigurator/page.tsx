import type { Metadata } from "next";
import { ConfiguratorLoader } from "@/components/builder/configurator-loader";
import { starterLayout } from "@/lib/builder/blocks";
import { loadLayout, loadProfile } from "@/lib/profile";
import { requireProfile } from "@/lib/session";
import { CUSTOM, isTemplate } from "@/lib/templates";

export const instant = false;
export const metadata: Metadata = { title: "Konfigurator – briefkit" };

export default async function ConfiguratorPage({ searchParams }: PageProps<"/app/konfigurator">) {
  const { user, profile } = await requireProfile();
  const { start } = await searchParams;
  const loaded = await loadProfile(profile.handle);
  if (!loaded?.kitId) throw new Error("Nie udało się wczytać profilu.");
  const saved = await loadLayout(loaded.kitId);

  return (
    <ConfiguratorLoader
      userId={user.id}
      view={loaded.view}
      saved={saved}
      initial={isTemplate(start) ? starterLayout(start) : (saved ?? starterLayout(loaded.template))}
      premium={loaded.premium}
      live={loaded.template === CUSTOM}
    />
  );
}
