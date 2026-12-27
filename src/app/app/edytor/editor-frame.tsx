"use client";

import Link from "next/link";
import { createContext, use, useCallback, useState, ViewTransition } from "react";
import { KitCard, type KitData } from "@/components/kit/kit-card";
import { ButtonLink } from "@/components/ui/button";
import { PageTitle } from "@/components/ui/heading";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { Logo } from "@/components/brand/logo";

type NavEvent = { preventDefault: () => void };

const DraftContext = createContext<(patch: Partial<KitData>) => void>(() => {});
const LeaveContext = createContext<(e: NavEvent) => void>(() => {});

/** Formularz kroku zgłasza niezapisane zmiany, a podgląd obok od razu je pokazuje. */
export const useDraft = () => use(DraftContext);
/** Dla linków wychodzących z kroku: pyta, zanim przepadną niezapisane zmiany. */
export const useLeaveGuard = () => use(LeaveContext);

type Props = {
  step: number;
  steps: readonly { title: string; hint: string }[];
  saved: KitData;
  children: React.ReactNode;
};

export function EditorFrame({ step, steps, saved, children }: Props) {
  const [draft, setDraft] = useState<{ step: number; patch: Partial<KitData> }>({ step, patch: {} });
  const report = useCallback(
    (patch: Partial<KitData>) => setDraft((d) => ({ step, patch: d.step === step ? { ...d.patch, ...patch } : patch })),
    [step],
  );
  const kit = { ...saved, ...(draft.step === step ? draft.patch : {}) };

  const dirty = JSON.stringify(kit) !== JSON.stringify(saved);
  const guard = (e: NavEvent) => {
    if (dirty && !window.confirm("Masz niezapisane zmiany w tym kroku. Wyjść bez zapisywania?")) e.preventDefault();
  };

  return (
    <LeaveContext value={guard}>
      <DraftContext value={report}>
        <div className="min-h-dvh">
          <header className="sticky top-0 z-10 border-b border-line bg-mist">
            <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-5">
              <Logo href="/app" />
              <div className="flex items-center gap-1">
                <ThemeToggle />
                <ButtonLink href="/app/profil" onNavigate={guard} variant="quiet" size="sm">
                  Wróć do panelu
                </ButtonLink>
              </div>
            </div>
          </header>

          <div className="mx-auto grid w-full max-w-6xl gap-12 px-5 py-8 lg:grid-cols-[1.2fr_0.8fr] lg:gap-20 lg:py-12">
            <main className="min-w-0">
              <nav aria-label="Kroki">
                <ol className="grid grid-cols-4 gap-2">
                  {steps.map((s, i) => {
                    const n = i + 1;
                    return (
                      <li key={s.title}>
                        <Link
                          href={`/app/edytor?krok=${n}`}
                          onNavigate={guard}
                          transitionTypes={n < step ? ["nav-back"] : []}
                          aria-current={n === step ? "step" : undefined}
                          className={`flex flex-col gap-2 py-2 text-xs font-semibold transition-colors sm:text-sm ${n === step ? "text-ink" : "text-dim hover:text-link"}`}
                        >
                          <span className="h-1.5 overflow-hidden rounded-full bg-lilac">
                            <span
                              className="block h-full origin-left rounded-full bg-violet transition-transform duration-500 ease-(--ease-out-soft)"
                              style={{ transform: `scaleX(${n <= step ? 1 : 0})` }}
                            />
                          </span>
                          {s.title}
                        </Link>
                      </li>
                    );
                  })}
                </ol>
              </nav>

              <ViewTransition
                key={step}
                enter={{ "nav-back": "step-back", default: "step-forward" }}
                exit={{ "nav-back": "step-back", default: "step-forward" }}
                default="none"
              >
                <div className="mt-8 flex flex-col gap-6">
                  <PageTitle hint={steps[step - 1].hint}>{steps[step - 1].title}</PageTitle>
                  {children}
                </div>
              </ViewTransition>
            </main>

            <aside className="hidden lg:block" aria-label="Podgląd">
              <div className="sticky top-28">
                <p className="mb-4 text-sm font-semibold text-dim">Tak zobaczy to marka</p>
                <div className="max-h-[calc(100dvh-11rem)] overflow-y-auto rounded-[2rem]">
                  <KitCard kit={kit} hints />
                </div>
              </div>
            </aside>
          </div>
        </div>
      </DraftContext>
    </LeaveContext>
  );
}
