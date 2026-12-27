"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { listHref, type ListState } from "@/lib/admin";
import { cx } from "@/lib/cx";

const FILTERS = [
  {
    key: "stan",
    label: "Profil",
    options: [
      ["", "Każdy profil"],
      ["published", "Opublikowany"],
      ["draft", "Szkic"],
    ],
  },
  {
    key: "plan",
    label: "Plan",
    options: [
      ["", "Każdy plan"],
      ["premium", "Premium"],
      ["free", "Darmowy"],
    ],
  },
  {
    key: "logowanie",
    label: "Ostatnie logowanie",
    options: [
      ["", "Logowanie: kiedykolwiek"],
      ["7", "W ostatnich 7 dniach"],
      ["30", "W ostatnich 30 dniach"],
      ["old", "Ponad 30 dni temu"],
    ],
  },
] as const;

export function ClientFilters({ state }: { state: ListState }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return (
    <div className={cx("flex flex-wrap gap-2 transition-opacity", pending && "opacity-60")}>
      {FILTERS.map((f) => (
        <select
          key={f.key}
          aria-label={f.label}
          value={state[f.key] ?? ""}
          onChange={(e) => {
            const value = e.target.value || null;
            startTransition(() => router.replace(listHref(state, { [f.key]: value }), { scroll: false }));
          }}
          className={cx(
            "h-10 cursor-pointer rounded-lg border px-2 text-sm font-bold transition-colors hover:border-edge",
            state[f.key] ? "border-violet bg-lilac text-link-deep" : "border-line bg-surface text-ink-soft",
          )}
        >
          {f.options.map(([v, label]) => (
            <option key={v} value={v}>
              {label}
            </option>
          ))}
        </select>
      ))}
    </div>
  );
}
