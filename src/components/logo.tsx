import Link from "next/link";

export function Logo({ href = "/", light = false }: { href?: string; light?: boolean }) {
  return (
    <Link
      href={href}
      className={`inline-flex items-center gap-1.5 font-(family-name:--font-display) text-2xl font-bold tracking-tight ${light ? "text-white" : "text-ink"}`}
    >
      <svg width="24" height="20" viewBox="0 0 24 20" aria-hidden="true">
        <path d="M8 1h13.5A1.5 1.5 0 0 1 23 2.500v15a1.5 1.5 0 0 1-1.500 1.500H8L1 10z" fill="var(--color-tag)" />
        <circle cx="8.500" cy="10" r="2" fill="var(--color-ink)" />
      </svg>
      kitly
    </Link>
  );
}
