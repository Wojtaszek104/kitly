import Link from "next/link";
import { cx } from "@/lib/cx";

/** Przełącznik widoku oparty na linkach, więc wybór zostaje w adresie strony. */
export function Segmented({
  label,
  items,
}: {
  label: string;
  items: { href: string; label: string; active: boolean }[];
}) {
  return (
    <nav aria-label={label} className="flex max-w-full overflow-x-auto rounded-xl bg-lilac p-1">
      {items.map((i) => (
        <Link
          key={i.href}
          href={i.href}
          scroll={false}
          aria-current={i.active ? "true" : undefined}
          className={cx(
            "flex min-h-10 shrink-0 items-center rounded-lg px-4 text-sm font-bold transition-colors",
            i.active ? "bg-white" : "text-violet-deep hover:underline",
          )}
        >
          {i.label}
        </Link>
      ))}
    </nav>
  );
}
