export const PRICE_TYPES = [
  { id: "from", label: "Cena od" },
  { id: "fixed", label: "Cena stała" },
  { id: "barter", label: "Barter" },
] as const;

export type PriceType = (typeof PRICE_TYPES)[number]["id"];

export function formatPrice(type: string, price: number | null) {
  if (type === "barter") return "barter";
  if (price === null) return "do ustalenia";
  const value = `${new Intl.NumberFormat("pl-PL").format(price)} zł`;
  return type === "from" ? `od ${value}` : value;
}

/** 8400 -> "8,4 tys." */
export function compactNumber(n: number) {
  return new Intl.NumberFormat("pl-PL", { notation: "compact", maximumFractionDigits: 1 }).format(n);
}

/** Adres konta twórcy na danej platformie. */
export function platformUrl(platform: string, username: string) {
  const u = encodeURIComponent(username);
  if (platform === "instagram") return `https://www.instagram.com/${u}`;
  if (platform === "tiktok") return `https://www.tiktok.com/@${u}`;
  if (platform === "youtube") return `https://www.youtube.com/@${u}`;
  return null;
}

export function initialsOf(name: string) {
  return name
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}
