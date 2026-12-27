"use client";

import { X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";

/** Obok listy na dużym ekranie, na mniejszych przykrywa ją. Esc zamyka, lista zostaje tam, gdzie była. */
export function ClientPanelFrame({
  closeHref,
  name,
  children,
}: {
  closeHref: string;
  name: string;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const panel = useRef<HTMLElement>(null);

  useEffect(() => {
    panel.current?.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") router.push(closeHref, { scroll: false });
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [router, closeHref]);

  return (
    <aside
      ref={panel}
      tabIndex={-1}
      aria-label={`Karta klienta: ${name}`}
      className="part-in overflow-y-auto bg-surface p-5 outline-none max-xl:fixed max-xl:inset-0 max-xl:z-30 sm:max-xl:left-auto sm:max-xl:w-[28rem] sm:max-xl:border-l sm:max-xl:border-line sm:max-xl:shadow-2xl xl:sticky xl:top-8 xl:h-[calc(100dvh-4rem)] xl:rounded-2xl xl:border xl:border-line"
    >
      <Link
        href={closeHref}
        scroll={false}
        aria-label="Zamknij kartę klienta"
        className="absolute top-4 right-4 flex size-11 items-center justify-center rounded-xl text-dim hover:bg-lilac hover:text-ink"
      >
        <X size={20} aria-hidden="true" />
      </Link>
      {children}
    </aside>
  );
}
