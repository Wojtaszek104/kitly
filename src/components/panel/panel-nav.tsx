"use client";

import {
  Calculator,
  Building2,
  ChartColumn,
  Handshake,
  LayoutTemplate,
  MessageSquare,
  ShieldCheck,
  UserRound,
  UsersRound,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cx } from "@/lib/cx";
import type { NavItem } from "@/lib/nav";

const ICONS = {
  chart: ChartColumn,
  user: UserRound,
  handshake: Handshake,
  calculator: Calculator,
  message: MessageSquare,
  layout: LayoutTemplate,
  building: Building2,
  users: UsersRound,
  team: ShieldCheck,
};

/** Na komputerze lista po lewej, na telefonie pasek na dole ekranu. */
export function PanelNav({ items }: { items: NavItem[] }) {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Panel"
      className="max-lg:fixed max-lg:inset-x-0 max-lg:bottom-0 max-lg:z-20 max-lg:border-t max-lg:border-line max-lg:bg-surface max-lg:pb-[env(safe-area-inset-bottom)] lg:flex-1"
    >
      <ul className="grid auto-cols-fr grid-flow-col lg:flex lg:flex-col lg:gap-1">
        {items.map(({ href, label, icon, badge = 0 }) => {
          const active = pathname.startsWith(href);
          const Icon = ICONS[icon];
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={cx(
                  "relative flex min-h-16 flex-col items-center justify-center gap-1 text-[0.6875rem] font-bold transition-colors duration-200 sm:text-xs lg:min-h-11 lg:flex-row lg:justify-start lg:gap-3 lg:rounded-xl lg:px-3 lg:text-base",
                  active
                    ? "text-link lg:bg-violet lg:text-white"
                    : "text-ink-soft hover:text-link lg:hover:bg-lilac lg:hover:text-link-deep",
                )}
              >
                <Icon size={21} aria-hidden="true" />
                {label}
                {badge > 0 && (
                  <span className="rounded-full bg-tag px-2 py-0.5 text-xs leading-none font-extrabold text-on-tag max-lg:absolute max-lg:top-2 max-lg:left-1/2 max-lg:ml-2 lg:ml-auto lg:py-1">
                    {badge > 99 ? "99+" : badge}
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
