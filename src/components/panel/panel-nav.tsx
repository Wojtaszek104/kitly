"use client";

import { Building2, ChartColumn, Handshake, Headset, LayoutTemplate, MessageSquare, UserRound } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cx } from "@/lib/cx";

const TABS = {
  creator: [
    { href: "/app/statystyki", label: "Statystyki", icon: ChartColumn },
    { href: "/app/profil", label: "Profil", icon: UserRound },
    { href: "/app/wspolprace", label: "Współprace", icon: Handshake },
    { href: "/app/wiadomosci", label: "Wiadomości", icon: MessageSquare },
    { href: "/app/szablony", label: "Szablony", icon: LayoutTemplate },
  ],
  company: [
    { href: "/app/wspolprace", label: "Współprace", icon: Handshake },
    { href: "/app/firma", label: "Dane firmy", icon: Building2 },
  ],
  staff: [{ href: "/app/obsluga", label: "Obsługa", icon: Headset }],
};

export type PanelRole = keyof typeof TABS;

/** Na komputerze lista po lewej, na telefonie pasek na dole ekranu. */
export function PanelNav({ roles, badges }: { roles: PanelRole[]; badges: Record<string, number> }) {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Panel"
      className="max-lg:fixed max-lg:inset-x-0 max-lg:bottom-0 max-lg:z-20 max-lg:border-t max-lg:border-line max-lg:bg-white max-lg:pb-[env(safe-area-inset-bottom)] lg:flex-1"
    >
      <ul className="grid auto-cols-fr grid-flow-col lg:flex lg:flex-col lg:gap-1">
        {roles
          .flatMap((r) => TABS[r])
          .map(({ href, label, icon: Icon }) => {
            const active = pathname.startsWith(href);
            const count = badges[href] ?? 0;
            return (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={cx(
                    "relative flex min-h-16 flex-col items-center justify-center gap-1 text-[0.6875rem] font-bold transition-colors sm:text-xs duration-200 lg:min-h-12 lg:flex-row lg:justify-start lg:gap-3 lg:rounded-xl lg:px-3 lg:text-base",
                    active
                      ? "text-violet lg:bg-violet lg:text-white"
                      : "text-ink-soft hover:text-violet lg:hover:bg-lilac lg:hover:text-violet-deep",
                  )}
                >
                  <Icon size={22} aria-hidden="true" />
                  {label}
                  {count > 0 && (
                    <span className="rounded-full bg-tag px-2 py-0.5 text-xs leading-none font-extrabold text-ink max-lg:absolute max-lg:top-2 max-lg:left-1/2 max-lg:ml-2 lg:ml-auto lg:py-1">
                      {count > 99 ? "99+" : count}
                      <span className="sr-only"> do sprawdzenia</span>
                    </span>
                  )}
                </Link>
              </li>
            );
          })}
      </ul>
    </nav>
  );
}
