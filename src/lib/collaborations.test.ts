import { describe, expect, it } from "vitest";
import { priceLabel, resultStats, summarize, type Collaboration } from "./collaborations";

type Item = Collaboration["collaboration_items"][number];

const item = (views: number | null, url: string | null = null): Item => ({
  id: "i",
  kind: "reel",
  url,
  views,
  updated_at: null,
  sort: 0,
});
const deal = (status: Collaboration["status"], price: number | null, items: Item[]): Collaboration => ({
  id: "c",
  company_name: "Firma",
  creator_name: "Ola",
  creator_handle: "ola",
  client_name: null,
  title: "Test",
  price_pln: price,
  due_date: null,
  status,
  created_at: "2026-12-27T12:00:00Z",
  collaboration_items: items,
});

describe("wyniki współprac", () => {
  it("nie liczy zaproszeń i odrzuconych", () => {
    const s = summarize([
      deal("active", 1000, [item(10_000, "https://x.pl")]),
      deal("invited", 5000, [item(null)]),
      deal("declined", 5000, [item(null)]),
    ]);
    expect(s).toEqual({ views: 10_000, published: 1, total: 1, spent: 1000, cpm: 100 });
  });

  it("za opublikowane uznaje też stories bez linku", () => {
    const s = summarize([deal("done", 300, [item(2100), item(null, "https://x.pl"), item(null)])]);
    expect([s.published, s.total]).toEqual([2, 3]);
  });

  it("koszt 1000 wyświetleń liczy tylko z płatnych współprac z wynikami", () => {
    const s = summarize([
      deal("active", 1200, [item(12_000)]),
      deal("active", 800, [item(null)]), // zapłacone, jeszcze bez wyników
      deal("active", 0, [item(50_000)]), // barter
    ]);
    expect(s.cpm).toBe(100);
    expect(s.spent).toBe(2000);
  });

  it("bez danych nie dzieli przez zero", () => {
    expect(summarize([]).cpm).toBeNull();
    expect(resultStats([]).at(-1)).toEqual(["Koszt 1000 wyświetleń", "brak danych"]);
  });

  it("nazywa cenę po ludzku", () => {
    expect(priceLabel(null)).toBe("do ustalenia");
    expect(priceLabel(0)).toBe("barter");
    expect(priceLabel(500)).toBe("500 zł");
  });
});
