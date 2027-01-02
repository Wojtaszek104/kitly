import { FORMATS, type FormatId } from "./rates";

/**
 * Stawka z kalkulatora, która po rejestracji staje się pierwszym pakietem w ofercie.
 * Jedzie w adresie i w danych konta jako kod („1ig.3st”) i kwota. Nazwę pakietu układamy sami, więc
 * podrobiony link nie wstawi do profilu cudzego tekstu.
 */
export type FirstOffer = { code: string; title: string; price: number };

type Counts = readonly { format: FormatId; count: number }[];

const MAX_COUNT = 20;
const MAX_PRICE = 1_000_000;
/** Tyle znaków mieści nazwa pakietu w bazie i w edytorze. */
const MAX_TITLE = 80;

function titleOf(items: Counts) {
  const title = items
    .map(({ format, count }) => {
      const { label } = FORMATS.find((f) => f.id === format)!;
      return count === 1 ? label : `${count} × ${label}`;
    })
    .join(" + ");
  return title.length <= MAX_TITLE ? title : "Pakiet publikacji";
}

export function parseFirstOffer(code: unknown, price: unknown): FirstOffer | null {
  if (typeof code !== "string" || code.length > 40) return null;
  const amount = Number(price);
  if (!Number.isInteger(amount) || amount <= 0 || amount > MAX_PRICE) return null;

  const items: { format: FormatId; count: number }[] = [];
  for (const part of code.split(".")) {
    const [, count, id] = /^(\d{1,2})([a-z]{2})$/.exec(part) ?? [];
    const format = FORMATS.find((f) => f.id === id)?.id;
    const n = Number(count);
    if (!format || n < 1 || n > MAX_COUNT || items.some((i) => i.format === format)) return null;
    items.push({ format, count: n });
  }
  return { code, title: titleOf(items), price: amount };
}

export function signupHref(items: Counts, price: number) {
  return `/rejestracja?oferta=${items.map((i) => `${i.count}${i.format}`).join(".")}&cena=${price}`;
}

/** Te same parametry co w `signupHref`, na powrót z Google. */
export function setOfferParams(params: URLSearchParams, { code, price }: FirstOffer) {
  params.set("oferta", code);
  params.set("cena", String(price));
}

export type CalculatorStart = { format: FormatId; views: number };

export function calculatorHref({ format, views }: CalculatorStart) {
  return `/kalkulator?format=${format}&wyswietlenia=${views}`;
}

export function parseCalculatorStart(format: unknown, views: unknown): CalculatorStart | null {
  const id = FORMATS.find((f) => f.id === format)?.id;
  const n = Number(views);
  return id && Number.isInteger(n) && n > 0 && n <= 100_000_000 ? { format: id, views: n } : null;
}
