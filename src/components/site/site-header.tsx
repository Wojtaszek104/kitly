import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { MobileMenu } from "./mobile-menu";

export const SITE_LINKS = [
  { href: "/kalkulator", label: "Kalkulator stawek" },
  { href: "/#jak-to-dziala", label: "Jak to działa" },
  { href: "/#co-dostajesz", label: "Co dostajesz" },
  { href: "/#pytania", label: "Pytania" },
];

/** Górne menu stron publicznych. `current` podświetla podstronę, na której jesteśmy. */
export function SiteHeader({ current }: { current?: string }) {
  return (
    <header className="sticky top-0 z-20 border-b border-line bg-mist">
      <div className="mx-auto flex h-18 w-full max-w-6xl items-center justify-between gap-4 px-5">
        <Logo />
        <nav aria-label="Główna" className="flex items-center gap-1 lg:gap-2">
          <div className="hidden items-center lg:mr-3 lg:flex">
            {SITE_LINKS.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                aria-current={current === l.href ? "page" : undefined}
                className="flex h-11 items-center px-3 text-sm font-semibold hover:text-link aria-[current]:text-link aria-[current]:underline aria-[current]:decoration-2 aria-[current]:underline-offset-8"
              >
                {l.label}
              </Link>
            ))}
          </div>
          <ThemeToggle className="max-lg:hidden" />
          <Link
            href="/login"
            className="hidden h-11 items-center rounded-xl px-4 text-sm font-semibold hover:bg-lilac sm:flex"
          >
            Zaloguj się
          </Link>
          <Link
            href="/rejestracja"
            className="flex h-11 items-center rounded-xl bg-violet px-4 text-sm font-semibold text-on-violet transition-colors hover:bg-violet-deep"
          >
            Załóż konto
          </Link>
          <MobileMenu links={[...SITE_LINKS, { href: "/login", label: "Zaloguj się" }]} current={current} />
        </nav>
      </div>
    </header>
  );
}
