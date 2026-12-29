"use client";

import { Menu, X } from "lucide-react";
import Link from "next/link";
import { useRef } from "react";
import { ThemeToggle } from "@/components/theme/theme-toggle";

/** Menu na telefonie i tablecie. <details> działa też, zanim wczyta się JavaScript. */
export function MobileMenu({ links, current }: { links: { href: string; label: string }[]; current?: string }) {
  const menu = useRef<HTMLDetailsElement>(null);
  return (
    <details ref={menu} className="group lg:hidden">
      <summary
        aria-label="Menu"
        className="flex size-11 cursor-pointer list-none items-center justify-center rounded-xl hover:bg-lilac [&::-webkit-details-marker]:hidden"
      >
        <Menu size={24} className="group-open:hidden" aria-hidden="true" />
        <X size={24} className="hidden group-open:block" aria-hidden="true" />
      </summary>
      <div className="part-in absolute inset-x-0 top-full border-b border-line bg-surface px-5 py-3 shadow-xl">
        {links.map((l) => (
          <Link
            key={l.href}
            href={l.href}
            aria-current={current === l.href ? "page" : undefined}
            onClick={() => menu.current?.removeAttribute("open")}
            className="flex min-h-13 items-center border-b border-line text-lg font-bold aria-[current]:text-link"
          >
            {l.label}
          </Link>
        ))}
        <ThemeToggle label className="mt-2 -ml-3" />
      </div>
    </details>
  );
}
