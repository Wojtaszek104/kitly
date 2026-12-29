import { describe, expect, it } from "vitest";
import { change, listHref, parseListState, relativeDay, searchTerm } from "./admin";

describe("adres listy klientów", () => {
  it("ignoruje nieznane i złośliwe wartości", () => {
    const s = parseListState({ typ: "hacker", sort: "drop", strona: "-5", klient: "../../etc", q: ["a", "b"] });
    expect(s).toMatchObject({ typ: null, sort: null, strona: 1, klient: null, q: "" });
  });

  it("zapisuje i odczytuje ten sam stan", () => {
    const state = parseListState({ q: "ola łódź", typ: "creator", sort: "name", kierunek: "asc", strona: "3" });
    const url = new URL(listHref(state, { strona: 3 }), "https://briefkit.pl");
    expect(parseListState(Object.fromEntries(url.searchParams))).toEqual(state);
  });

  it("zmiana filtra wraca na pierwszą stronę, a otwarcie klienta nie", () => {
    const state = parseListState({ strona: "4" });
    expect(listHref(state, { typ: "company" })).toBe("/admin/klienci?typ=company");
    expect(listHref(state, { klient: "abc" })).toBe("/admin/klienci?strona=4&klient=abc");
  });
});

describe("zmiana procentowa", () => {
  it.each([
    [10, 8, "+25%", true],
    [6, 8, "−25%", false],
    [8, 8, "bez zmian", null],
    [5, 0, "poprzednio 0", true],
    [0, 0, "bez zmian", null],
    [0, 4, "−100%", false],
  ])("%i wobec %i to %s", (now, before, text, up) => {
    expect(change(now, before)).toEqual({ text, up });
  });
});

describe("dni względem dziś", () => {
  // 00:30 w Polsce to jeszcze poprzedni dzień w UTC.
  const now = new Date("2026-12-27T23:30:00Z");
  it.each([
    ["2026-12-27T23:10:00Z", "dziś"],
    ["2026-12-27T22:50:00Z", "wczoraj"],
    ["2026-12-20T12:00:00Z", "8 dni temu"],
    ["2026-10-01T12:00:00Z", "1.10.2026"],
  ])("%s to %s", (iso, text) => {
    expect(relativeDay(iso, now)).toBe(text);
  });
  it("brak logowania to nigdy", () => expect(relativeDay(null, now)).toBe("nigdy"));
});

describe("szukanie klienta", () => {
  it.each([
    "https://briefkit.pl/@ola.gotuje",
    "www.briefkit.pl/@ola.gotuje",
    "http://localhost:3000/@ola.gotuje",
    " @ola.gotuje ",
  ])("link „%s” szuka po nicku", (q) => expect(searchTerm(q)).toBe("@ola.gotuje"));

  it.each(["ola@example.com", "Ola Łącka", "50/50"])("nie zmienia zwykłego tekstu: %s", (q) => {
    expect(searchTerm(q)).toBe(q);
  });
});
