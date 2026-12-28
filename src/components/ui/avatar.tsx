import { cx } from "@/lib/cx";
import { initialsOf } from "@/lib/format";

/** Rozmiar i wielkość liter podaje miejsce użycia, np. "size-16 text-2xl". */
export function Avatar({ src, name, className }: { src: string | null; name: string; className: string }) {
  if (src) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt="" className={cx("shrink-0 rounded-full object-cover", className)} />;
  }
  return (
    <span
      aria-hidden="true"
      className={cx(
        "flex shrink-0 items-center justify-center rounded-full bg-violet font-display font-extrabold text-on-violet",
        className,
      )}
    >
      {initialsOf(name) || "?"}
    </span>
  );
}
