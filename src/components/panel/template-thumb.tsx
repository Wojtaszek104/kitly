import { ProfileTemplate } from "@/components/profile/templates";
import type { ProfileView } from "@/lib/profile";
import type { TemplateId } from "@/lib/templates";

/** Prawdziwy szablon w szerokości 1100 px, pomniejszony do kafelka. Niewidoczny dla czytników i klawiatury. */
export function TemplateThumb({ template, view }: { template: TemplateId; view: ProfileView }) {
  return (
    <div className="@container relative aspect-[4/5] overflow-hidden bg-surface" inert aria-hidden="true">
      <div className="still absolute top-0 left-0 w-[1100px] origin-top-left [transform:scale(calc(100cqw/1100px))]">
        <ProfileTemplate template={template} p={view} contact={null} />
      </div>
    </div>
  );
}
