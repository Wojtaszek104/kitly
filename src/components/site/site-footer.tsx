import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { SITE_LINKS } from "./site-header";

const LINKS = [
  ...SITE_LINKS.filter((l) => l.href !== "/#co-dostajesz"),
  { href: "/rejestracja?typ=firma", label: "Konto dla firmy lub agencji" },
  { href: "/login", label: "Zaloguj się" },
];

export function SiteFooter() {
  return (
    <footer className="bg-night text-white">
      <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-6 px-5 py-10">
        <Logo light />
        <nav aria-label="Stopka" className="flex flex-wrap gap-x-6 text-sm">
          {LINKS.map((l) => (
            <Link key={l.href} href={l.href} className="py-2 hover:underline">
              {l.label}
            </Link>
          ))}
        </nav>
      </div>
    </footer>
  );
}
