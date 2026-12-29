import { cx } from "@/lib/cx";

const control =
  "w-full min-w-0 rounded-xl border border-line bg-surface px-4 text-base font-medium text-ink transition-[border-color,box-shadow] duration-200 placeholder:text-edge hover:border-edge focus:border-violet focus:shadow-[0_0_0_4px_var(--color-lilac)] focus:outline-none";

/** Podpis + pole. Label obejmuje pole, więc nie trzeba pilnować id. */
export function Field({
  label,
  hint,
  className,
  children,
}: {
  label: string;
  hint?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <label className={cx("flex min-w-0 flex-col gap-1.5 text-sm font-bold text-ink-soft", className)}>
      {label}
      {children}
      {hint && <span className="font-medium text-dim">{hint}</span>}
    </label>
  );
}

export function Input({ className, ...rest }: React.ComponentProps<"input">) {
  return <input className={cx(control, "h-12", className)} {...rest} />;
}

export function Textarea({ className, ...rest }: React.ComponentProps<"textarea">) {
  return <textarea className={cx(control, "py-3", className)} {...rest} />;
}

export function Select({ className, ...rest }: React.ComponentProps<"select">) {
  return <select className={cx(control, "h-12", className)} {...rest} />;
}

/** Pole z nieedytowalnym początkiem, np. „briefkit.pl/@”. */
export function PrefixInput({ prefix, className, ...rest }: React.ComponentProps<"input"> & { prefix: string }) {
  return (
    <span
      className={cx(
        "flex h-12 items-center rounded-xl border border-line bg-surface px-4 text-base font-medium focus-within:border-violet focus-within:shadow-[0_0_0_4px_var(--color-lilac)]",
        className,
      )}
    >
      <span className="text-dim">{prefix}</span>
      <input className="h-full min-w-0 flex-1 text-ink outline-none placeholder:text-edge" {...rest} />
    </span>
  );
}
