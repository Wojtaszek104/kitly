import { describe, expect, it } from "vitest";
import {
  breakEvenViews,
  EMPTY_INPUT,
  estimateRate,
  FORMATS,
  perViewPayout,
  priceBySize,
  quote,
  sliderToViews,
  type QuoteInput,
} from "./rates";

const reel = (views: number, count = 1) => ({ format: "ig" as const, count, views });
const q = (patch: Partial<QuoteInput>) => quote({ ...EMPTY_INPUT, items: [reel(10_000)], ...patch });

describe("wycena", () => {
  it("bez wielkości konta liczy z samych wyświetleń", () => {
    expect(q({}).base).toEqual({ low: 300, high: 800, point: 550 });
  });

  it("z wielkością konta bierze średnią dwóch szacunków", () => {
    // 10 tys. obserwujących: typowo 700 zł, czyli 525–875 zł.
    expect(q({ followers: 10_000 }).base).toEqual({ low: 410, high: 840, point: 630 });
  });

  it("nie schodzi poniżej kosztu pracy i mówi o tym", () => {
    const r = q({ items: [reel(500)], hours: 4, hourly: 50, costs: 30 });
    expect(r).toMatchObject({ low: 230, high: 230, point: 230, workDecides: true });
    expect(q({ hours: 1 }).workDecides).toBe(false);
  });

  it("zaangażowanie przesuwa cenę w widełkach, ale ich nie zmienia", () => {
    const [weak, average, strong] = [1, 4, 9].map((engagement) => q({ engagement }));
    expect([weak.point, average.point, strong.point]).toEqual([430, 550, 680]);
    expect([weak.high, strong.high]).toEqual([800, 800]);
  });

  it("dopłaty liczy od ceny publikacji, a suma pozycji zgadza się z całością", () => {
    const r = q({ rights: "month", exclusivity: "quarter", fromAccount: true });
    expect(r.extras.map((e) => e.percent)).toEqual([30, 35, 25]);
    expect(r.base.point + r.extras.reduce((sum, e) => sum + e.amount, 0)).toBe(r.point);
    expect(r.low).toBeLessThanOrEqual(r.point);
    expect(r.high).toBeGreaterThanOrEqual(r.point);
  });

  it("mnoży przez liczbę publikacji i sumuje różne formaty", () => {
    expect(q({ items: [reel(10_000, 3)] }).base.low).toBe(900);
    expect(q({ items: [reel(10_000), { format: "tt", count: 1, views: 10_000 }] })).toMatchObject({
      views: 20_000,
      low: 450,
    });
  });

  it("puste dane dają zero, a nie błąd", () => {
    expect(quote(EMPTY_INPUT)).toMatchObject({ low: 0, high: 0, point: 0, workDecides: false });
  });
});

describe("cena według wielkości konta", () => {
  const points = FORMATS[0].bySize;

  it("trafia w dane na granicach i rośnie płynnie", () => {
    expect([1_000, 10_000, 50_000].map((f) => Math.round(priceBySize(points, f)!))).toEqual([250, 700, 2200]);
    expect(priceBySize(points, 10_001)! / priceBySize(points, 10_000)!).toBeLessThan(1.001);
  });

  it("nie zgaduje poza zakresem danych", () => {
    expect([0, 999, 50_001].map((f) => priceBySize(points, f))).toEqual([null, null, null]);
    expect(priceBySize(null, 5_000)).toBeNull();
  });
});

describe("rozliczenie od wyświetleń", () => {
  it("liczy wypłatę i pilnuje limitu", () => {
    expect(perViewPayout(10_000, { rate: 5, cap: 0 })).toBe(500);
    expect(perViewPayout(100_000, { rate: 5, cap: 1_000 })).toBe(1_000);
  });

  it("wskazuje, od ilu wyświetleń dogania stałą cenę", () => {
    expect(breakEvenViews(550, { rate: 5, cap: 0 })).toBe(11_000);
    expect(breakEvenViews(550, { rate: 5, cap: 500 })).toBeNull();
    expect(breakEvenViews(550, { rate: 0, cap: 0 })).toBeNull();
  });
});

describe("mały kalkulator na stronie głównej", () => {
  it.each(FORMATS.map((f) => f.id))("format %s: więcej wyświetleń nigdy nie daje niższej stawki", (format) => {
    let previous = 0;
    for (let v = 0; v <= 100; v++) {
      const { low, high } = estimateRate(format, sliderToViews(v));
      expect(low).toBeGreaterThan(0);
      expect(low).toBeLessThanOrEqual(high);
      expect(low).toBeGreaterThanOrEqual(previous);
      previous = low;
    }
  });

  it("suwak obejmuje od 500 do 200 000 wyświetleń", () => {
    expect([sliderToViews(0), sliderToViews(100)]).toEqual([500, 200_000]);
  });
});
