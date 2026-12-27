import { describe, expect, it } from "vitest";
import { formatPrice, initialsOf, platformUrl } from "./format";
import { handleSchema, isReserved } from "./handle";
import { estimateRate, sliderToViews } from "./rates";
import { describeChange, fillDays, sumViews } from "./stats";
import { isTemplate } from "./templates";

/** Intl wstawia twarde spacje, które w teście wyglądają jak zwykłe. */
const plain = (s: string) => s.replace(/\s/g, " ");

describe("kalkulator stawek", () => {
  it("dla małych zasięgów trzyma się minimum", () => {
    expect(estimateRate("ig", 0)).toEqual(estimateRate("ig", 500));
    expect(estimateRate("ig", 0).low).toBeGreaterThan(0);
  });

  it.each(["ig", "tt", "st"] as const)("format %s: więcej wyświetleń nigdy nie daje niższej stawki", (format) => {
    let previous = 0;
    for (let v = 0; v <= 100; v++) {
      const { low, high } = estimateRate(format, sliderToViews(v));
      expect(low).toBeLessThan(high);
      expect(low).toBeGreaterThanOrEqual(previous);
      previous = low;
    }
  });

  it("suwak obejmuje od 500 do 200 000 wyświetleń", () => {
    expect([sliderToViews(0), sliderToViews(100)]).toEqual([500, 200_000]);
  });
});

describe("ceny i nazwy", () => {
  it("pokazuje cenę zależnie od typu", () => {
    expect(plain(formatPrice("from", 350))).toBe("od 350 zł");
    expect(plain(formatPrice("fixed", 12_500))).toBe("12 500 zł");
    expect(formatPrice("barter", null)).toBe("barter");
    expect(formatPrice("from", null)).toBe("do ustalenia");
  });

  it("nazwa konta nie wyjdzie poza adres platformy", () => {
    expect(platformUrl("instagram", "../evil?x=1")).toBe("https://www.instagram.com/..%2Fevil%3Fx%3D1");
  });

  it("inicjały z najwyżej dwóch słów", () => {
    expect(initialsOf("ola maria nowak")).toBe("OM");
  });
});

describe("nick", () => {
  it.each(["ola", "ola.gotuje", "ola_90", "  OLA  "])("przyjmuje „%s”", (h) =>
    expect(handleSchema.safeParse(h).success).toBe(true),
  );
  it.each(["ol", "ola gotuje", "żaneta", "ola/admin", "a".repeat(31)])("odrzuca „%s”", (h) =>
    expect(handleSchema.safeParse(h).success).toBe(false),
  );
  it("rezerwuje adresy serwisu", () => {
    expect(isReserved("admin")).toBe(true);
    expect(isReserved("ola")).toBe(false);
  });
});

describe("statystyki wejść", () => {
  const today = new Date("2026-03-01T10:00:00Z");

  it("uzupełnia dni bez wejść zerami, także na przełomie miesiąca", () => {
    const days = fillDays(
      [
        { day: "2026-02-28", views: 4 },
        { day: "2026-01-01", views: 99 },
      ],
      3,
      today,
    );
    expect(days).toEqual([
      { day: "2026-02-27", views: 0 },
      { day: "2026-02-28", views: 4 },
      { day: "2026-03-01", views: 0 },
    ]);
    expect(sumViews(days)).toBe(4);
  });

  it("opisuje zmianę słowami", () => {
    expect(describeChange(10, 7, 7)).toBe("O 3 więcej niż w poprzednich 7 dniach");
    expect(describeChange(7, 10, 7)).toBe("O 3 mniej niż w poprzednich 7 dniach");
    expect(describeChange(7, 7, 30)).toBe("Tyle samo co w poprzednich 30 dniach");
  });
});

it("nieznany szablon nie przejdzie", () => {
  expect([isTemplate("karta"), isTemplate("inny"), isTemplate(null)]).toEqual([true, false, false]);
});
