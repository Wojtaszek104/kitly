import type { Metadata } from "next";
import { NewCollaborationForm } from "@/components/collaborations/new-form";
import { BackLink } from "@/components/ui/back-link";
import { PageTitle } from "@/components/ui/heading";
import { requireCompany } from "@/lib/session";

export const instant = false;
export const metadata: Metadata = { title: "Nowa współpraca – briefkit" };

export default async function NewCollaborationPage() {
  const { company } = await requireCompany();
  return (
    <div className="flex max-w-2xl flex-col gap-8">
      <BackLink href="/app/wspolprace">Współprace</BackLink>
      <PageTitle hint="Twórca dostanie zaproszenie w swoim panelu i potwierdzi warunki.">Nowa współpraca</PageTitle>
      <NewCollaborationForm agency={company.kind === "agency"} />
    </div>
  );
}
