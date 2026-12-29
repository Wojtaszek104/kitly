import type { Metadata } from "next";
import { PageTitle } from "@/components/ui/heading";
import { requireCompany } from "@/lib/session";
import { CompanyDetailsForm } from "./details-form";

export const instant = false;
export const metadata: Metadata = { title: "Dane firmy – briefkit" };

export default async function CompanyPage() {
  const { user, company } = await requireCompany();
  return (
    <div className="flex max-w-2xl flex-col gap-8">
      <PageTitle hint="Tę nazwę widzą twórcy przy współpracach.">Dane firmy</PageTitle>
      <CompanyDetailsForm name={company.name} city={company.city ?? ""} email={user.email ?? ""} />
    </div>
  );
}
