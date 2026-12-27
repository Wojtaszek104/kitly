import { cx } from "@/lib/cx";

export function PageTitle({
  hint,
  className,
  children,
}: {
  hint?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={cx("flex flex-col gap-2", className)}>
      <h1 className="font-display text-4xl font-extrabold tracking-[-0.03em] break-words sm:text-5xl">{children}</h1>
      {hint && <p className="max-w-xl text-lg text-ink-soft">{hint}</p>}
    </div>
  );
}

export function CardTitle({ children }: { children: React.ReactNode }) {
  return <h2 className="font-display text-xl font-extrabold tracking-tight">{children}</h2>;
}
