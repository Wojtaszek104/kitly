import { ArrowDown, ArrowUp } from "lucide-react";
import { change } from "@/lib/admin";
import { cx } from "@/lib/cx";

/** Kierunek pokazuje strzałka i znak, kolor tylko pomaga. */
export function Change({ now, before }: { now: number; before: number }) {
  const { text, up } = change(now, before);
  const Icon = up ? ArrowUp : ArrowDown;
  return (
    <span
      title={`Poprzednio: ${before.toLocaleString("pl-PL")}`}
      className={cx(
        "inline-flex items-center gap-0.5 text-sm font-bold whitespace-nowrap",
        up === null ? "text-dim" : up ? "text-leaf-deep" : "text-red-700",
      )}
    >
      {up !== null && before > 0 && <Icon size={15} strokeWidth={3} aria-hidden="true" />}
      {text}
    </span>
  );
}
