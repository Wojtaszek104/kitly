import { describe, expect, it } from "vitest";
import { calculatorHref, parseCalculatorStart, parseFirstOffer, setOfferParams, signupHref } from "./first-offer";
import { FORMATS } from "./rates";
import { offersSchema } from "./validation";

const query = (href: string) => new URL(href, "https://briefkit.pl").searchParams;
const roundTrip = (...args: Parameters<typeof signupHref>) => {
  const q = query(signupHref(...args));
  return parseFirstOffer(q.get("oferta"), q.get("cena"));
};

describe("stawka z kalkulatora w pierwszej ofercie", () => {
  it("przechodzi przez adres bez zmian", () => {
    expect(roundTrip([{ format: "ig", count: 1 }], 200)).toEqual({
      code: "1ig",
      title: "Rolka na Instagramie",
      price: 200,
    });
    expect(
      roundTrip(
        [
          { format: "tt", count: 2 },
          { format: "st", count: 1 },
        ],
        850,
      )?.title,
    ).toBe("2 × Film na TikToku + Pakiet 3 stories");
  });

  it("wraca z Google bez zmian", () => {
    const offer = roundTrip(
      [
        { format: "ig", count: 1 },
        { format: "st", count: 3 },
      ],
      850,
    )!;
    const q = new URLSearchParams();
    setOfferParams(q, offer);
    expect(parseFirstOffer(q.get("oferta"), q.get("cena"))).toEqual(offer);
  });

  it("nawet największe zlecenie jest poprawnym pakietem", () => {
    const { title, price } = roundTrip(
      FORMATS.map((f) => ({ format: f.id, count: 20 })),
      1_000_000,
    )!;
    const offer = { id: crypto.randomUUID(), title, description: "", priceType: "from", price: String(price) };
    expect(offersSchema.safeParse([offer]).success).toBe(true);
  });

  it.each([
    [undefined, "200"],
    ["", "200"],
    ["1xx", "200"],
    ["0ig", "200"],
    ["21ig", "200"],
    ["1ig.1ig", "200"],
    ["Kup teraz", "200"],
    [["1ig", "1tt"], "200"],
    ["1ig", undefined],
    ["1ig", "0"],
    ["1ig", "-5"],
    ["1ig", "12.5"],
    ["1ig", "1000001"],
  ])("odrzuca %j za %j", (code, price) => expect(parseFirstOffer(code, price)).toBeNull());
});

describe("start pełnego kalkulatora", () => {
  it("dostaje format i wyświetlenia ze strony głównej", () => {
    const q = query(calculatorHref({ format: "tt", views: 6200 }));
    expect(parseCalculatorStart(q.get("format"), q.get("wyswietlenia"))).toEqual({ format: "tt", views: 6200 });
  });

  it.each([
    [undefined, undefined],
    ["xx", "6200"],
    ["ig", "abc"],
    ["ig", "0"],
  ])("odrzuca %j i %j", (format, views) => expect(parseCalculatorStart(format, views)).toBeNull());
});
