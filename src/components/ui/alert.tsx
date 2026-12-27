import { cx } from "@/lib/cx";

const TONES = {
  error: "bg-danger-soft text-danger",
  success: "bg-leaf text-leaf-deep",
  notice: "bg-tag text-on-tag",
};

/** Nic nie renderuje bez treści, więc można go wstawić bez warunku. */
export function Alert({
  tone = "error",
  className,
  children,
}: {
  tone?: keyof typeof TONES;
  className?: string;
  children?: React.ReactNode;
}) {
  if (!children) return null;
  return (
    <p
      role={tone === "error" ? "alert" : "status"}
      className={cx("part-in rounded-xl px-4 py-3 text-sm font-semibold", TONES[tone], className)}
    >
      {children}
    </p>
  );
}
