import { cx } from "@/lib/cx";

type Tag = "section" | "div" | "fieldset" | "article";

export function Card({ as: As = "section", className, ...rest }: { as?: Tag } & React.HTMLAttributes<HTMLElement>) {
  return (
    <As
      className={cx("flex min-w-0 flex-col gap-4 rounded-3xl border border-line bg-surface p-5 sm:p-6", className)}
      {...rest}
    />
  );
}
