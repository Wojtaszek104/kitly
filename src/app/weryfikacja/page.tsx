import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthHeading, AuthSwitch } from "@/components/auth/auth-heading";
import { AuthShell } from "@/components/auth/auth-shell";
import { afterSecondStep } from "@/lib/auth";
import { getAccount, getSecondStep } from "@/lib/session";
import { EnrollForm } from "./enroll-form";
import { VerifyForm } from "./verify-form";

export const instant = false;
export const metadata: Metadata = { title: "Weryfikacja dwuetapowa – briefkit", robots: { index: false } };

/** Drugi krok logowania obsługi briefkit. Przy pierwszym wejściu łączy konto z aplikacją w telefonie. */
export default async function SecondStepPage({ searchParams }: PageProps<"/weryfikacja">) {
  const next = afterSecondStep((await searchParams).dalej);
  const [{ staff }, { factorId, passed }] = await Promise.all([getAccount(), getSecondStep()]);
  if (passed) redirect(next);
  if (!staff && !factorId) redirect("/app");

  return (
    <AuthShell>
      <div className="rise flex flex-col gap-7">
        {factorId ? (
          <>
            <AuthHeading title="Podaj kod">Otwórz aplikację w telefonie i przepisz kod dla briefkit.</AuthHeading>
            <VerifyForm factorId={factorId} next={next} />
          </>
        ) : (
          <>
            <AuthHeading title="Włącz weryfikację dwuetapową">
              Panel administracyjny wymaga hasła i kodu z telefonu. Ustawiasz to raz.
            </AuthHeading>
            <EnrollForm next={next} />
          </>
        )}
        <AuthSwitch href="/app" label="Wróć do swojego konta" />
      </div>
    </AuthShell>
  );
}
