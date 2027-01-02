import { describe, expect, it } from "vitest";
import {
  breakEvenViews,
  EMPTY_INPUT,
  estimateRate,
  FORMATS,
  isUnusual,
  itemRange,
  MAX_FOLLOWERS,
  perViewPayout,
  priceBySize,
  quote,
  sliderToViews,
  type QuoteInput,
} from "./rates";

const reel = (views: number, followers: number | null = null, count = 1) => ({
  format: "ig" as const,
  count,
  views,
  followers,
});
const q = (patch: Partial<QuoteInput>) => quote({ ...EMPTY_INPUT, items: [reel(10_000)], ...patch });
const middle = ([low, high]: [number, number]) => (low + high) / 2;

/** Od 100 do 250 000 obserwujących, w równych krokach procentowych. */
const FOLLOWERS = Array.from({ length: 400 }, (_, i) => Math.round(100 * (MAX_FOLLOWERS / 100) ** (i / 399)));
const VIEWS = [50, 500, 6_000, 40_000, 300_000, 2_000_000];

describe.each(FORMATS.map((f) => f.id))("rzetelność wyceny: %s", (format) => {
  it("większe konto nigdy nie dostaje niższej ceny i nie ma skoków", () => {
    for (const views of VIEWS) {
      FOLLOWERS.reduce((smaller, followers) => {
        const [a, b] = [smaller, followers].map((n) => middle(itemRange({ format, views, followers: n })));
        expect(b).toBeGreaterThanOrEqual(a);
        // Konta różnią się o ok. 2%, więc cena też może różnić się najwyżej o kilka procent.
        expect(b / a).toBeLessThan(1.03);
        return followers;
      });
    }
  });

  it("jeden obserwujący więcej na granicy przedziału niczego nie zmienia", () => {
    for (const edge of [1_000, 10_000, 50_000, 200_000]) {
      const [a, b] = [edge, edge + 1].map((followers) => middle(itemRange({ format, views: 6_000, followers })));
      expect(b / a).toBeCloseTo(1, 3);
    }
  });

  it("więcej wyświetleń zawsze podnosi cenę", () => {
    for (const followers of [500, 8_000, 60_000, MAX_FOLLOWERS]) {
      VIEWS.reduce((fewer, views) => {
        expect(middle(itemRange({ format, views, followers }))).toBeGreaterThan(
          middle(itemRange({ format, views: fewer, followers })),
        );
        return views;
      });
    }
  });

  it("cena według wielkości konta trafia w dane źródłowe i nie spada", () => {
    const points = FORMATS.find((f) => f.id === format)!.bySize;
    for (const [followers, price] of points) expect(priceBySize(points, followers)).toBeCloseTo(price, 5);
  });
});

describe("wycena", () => {
  it("bez wielkości konta liczy z samych wyświetleń", () => {
    expect(q({}).base).toEqual({ low: 300, high: 800, point: 550 });
  });

  it("z wielkością konta wynik leży między oboma szacunkami", () => {
    // Same wyświetlenia: 300–800 zł. Konto 10 tys.: 700 zł, czyli 525–875 zł.
    expect(q({ items: [reel(10_000, 10_000)] }).base).toEqual({ low: 400, high: 840, point: 620 });
  });

  it("nie liczy pełnej stawki za obserwujących, którzy nie oglądają", () => {
    // Sama wielkość konta dałaby 8250 zł, same wyświetlenia 330 zł.
    const { point } = q({ items: [reel(6_000, 250_000)] });
    expect(point).toBeGreaterThan(330);
    expect(point).toBeLessThan(8250 / 4);
  });

  it("nie schodzi poniżej kosztu pracy i mówi o tym", () => {
    const r = q({ items: [reel(500)], hours: 4, hourly: 50, costs: 30 });
    expect(r).toMatchObject({ low: 230, high: 230, point: 230, workDecides: true });
    expect(q({ hours: 1 }).workDecides).toBe(false);
  });

  it("zaangażowanie przesuwa cenę płynnie i nie wychodzi poza widełki", () => {
    let previous = 0;
    for (let engagement = 0; engagement <= 100; engagement += 0.1) {
      const r = q({ engagement });
      expect(r.point).toBeGreaterThanOrEqual(previous);
      expect(r.point - previous).toBeLessThanOrEqual(previous ? 20 : Infinity);
      expect(r.point).toBeGreaterThanOrEqual(r.low);
      expect(r.point).toBeLessThanOrEqual(r.high);
      previous = r.point;
    }
    expect(q({ engagement: 4.4 }).point).toBe(q({}).point);
  });

  it("dopłaty liczy od ceny publikacji, a suma pozycji zgadza się z całością", () => {
    const r = q({ rights: "month", exclusivity: "quarter", fromAccount: true });
    expect(r.extras.map((e) => e.percent)).toEqual([30, 35, 25]);
    expect(r.base.point + r.extras.reduce((sum, e) => sum + e.amount, 0)).toBe(r.point);
    expect(r.low).toBeLessThanOrEqual(r.point);
    expect(r.high).toBeGreaterThanOrEqual(r.point);
  });

  it("mnoży przez liczbę publikacji i sumuje różne formaty", () => {
    expect(q({ items: [reel(10_000, null, 3)] }).base.low).toBe(900);
    const both = q({ items: [reel(10_000), { format: "st", count: 1, views: 1_000, followers: null }] });
    expect(both).toMatchObject({ views: 13_000, low: 390 });
  });

  it("puste dane dają zero, a nie błąd", () => {
    expect(quote(EMPTY_INPUT)).toMatchObject({ low: 0, high: 0, point: 0, workDecides: false });
    expect(q({ items: [reel(0, 0)] }).point).toBe(0);
  });

  it("ostrzega, gdy wyświetlenia nie pasują do wielkości konta", () => {
    expect(isUnusual(reel(6_000, 8_000))).toBe(false);
    expect(isUnusual(reel(6_000, 250_000))).toBe(true);
    expect(isUnusual(reel(500_000, 2_000))).toBe(true);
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

  it("mówi, kiedy cenę wyznacza praca, a nie wyświetlenia", () => {
    expect(estimateRate("ig", 1_000)).toMatchObject({ low: 200, high: 200, floor: "all" });
    expect(estimateRate("ig", 6_200)).toMatchObject({ low: 200, high: 500, floor: "low" });
    expect(estimateRate("ig", 20_000).floor).toBeNull();
  });

  it("suwak obejmuje od 500 do 200 000 wyświetleń", () => {
    expect([sliderToViews(0), sliderToViews(100)]).toEqual([500, 200_000]);
  });
});
