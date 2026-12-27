import { cx } from "@/lib/cx";

const TONES = {
  lilac: "bg-lilac text-violet-deep",
  leaf: "bg-leaf text-leaf-deep",
  white: "bg-white text-violet-deep",
  tag: "bg-tag text-ink",
  muted: "bg-mist text-dim",
};

export function Badge({
  tone = "lilac",
  className,
  children,
}: {
  tone?: keyof typeof TONES;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <span className={cx("inline-block shrink-0 rounded-full px-3 py-1 text-sm font-bold", TONES[tone], className)}>
      {children}
    </span>
  );
}
