import { cva, type VariantProps } from "class-variance-authority";
import Link from "next/link";

const button = cva(
  "inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl text-center font-bold transition-[background-color,border-color,color,transform] duration-200 active:scale-[0.98] disabled:cursor-default disabled:opacity-60",
  {
    variants: {
      variant: {
        primary: "bg-violet text-on-violet hover:bg-violet-deep",
        dark: "bg-ink text-surface hover:bg-violet-deep hover:text-on-violet",
        plain: "border border-line bg-surface text-ink hover:border-edge",
        dashed:
          "border border-dashed border-edge text-ink-soft hover:border-violet hover:bg-lilac hover:text-link-deep",
        quiet: "text-ink hover:bg-lilac",
        danger: "text-danger hover:bg-danger-soft",
      },
      size: { md: "min-h-12 px-6 py-2", sm: "min-h-11 px-4 py-2 text-sm" },
    },
    defaultVariants: { variant: "primary", size: "md" },
  },
);

type Look = VariantProps<typeof button>;

export function Button({ variant, size, className, type = "button", ...rest }: Look & React.ComponentProps<"button">) {
  return <button type={type} className={button({ variant, size, className })} {...rest} />;
}

export function ButtonLink({ variant, size, className, ...rest }: Look & React.ComponentProps<typeof Link>) {
  return <Link className={button({ variant, size, className })} {...rest} />;
}

/** Wygląda jak przycisk, otwiera wybór pliku. */
export function FileButton({
  variant,
  size,
  className,
  children,
  ...input
}: Look & Omit<React.ComponentProps<"input">, "type" | "size">) {
  return (
    <label
      className={button({
        variant,
        size,
        className: `has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-violet ${className ?? ""}`,
      })}
    >
      {children}
      <input type="file" className="sr-only" {...input} />
    </label>
  );
}
