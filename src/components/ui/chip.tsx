import { cx } from "@/lib/cx";

/** Okrągły przycisk do wyboru lub podpowiedzi. */
export function Chip({ selected, className, ...rest }: React.ComponentProps<"button"> & { selected?: boolean }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      className={cx(
        "h-11 cursor-pointer rounded-full border px-4 text-sm font-bold transition-colors duration-200 disabled:cursor-default disabled:opacity-45",
        selected
          ? "border-violet bg-violet text-white"
          : "border-line bg-surface text-ink-soft enabled:hover:border-violet",
        className,
      )}
      {...rest}
    />
  );
}
