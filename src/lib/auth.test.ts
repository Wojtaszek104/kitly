import { describe, expect, it } from "vitest";
import { authError, failedReturn, passwordSchema, repeatedSignup, returnError } from "./auth";

const ok = (v: string) => passwordSchema.safeParse(v).success;

describe("hasło", () => {
  it("wymaga 8 znaków i nie obcina spacji", () => {
    expect(ok("1234567")).toBe(false);
    expect(ok("12345678")).toBe(true);
    expect(passwordSchema.parse(" haslo ze spacja ")).toBe(" haslo ze spacja ");
  });
  it("liczy bajty, bo baza ucina hasło po 72", () => {
    expect(ok("a".repeat(72))).toBe(true);
    expect(ok("a".repeat(73))).toBe(false);
    expect(ok("ż".repeat(37))).toBe(false);
  });
});

describe("komunikaty", () => {
  it("nie zdradzają, czy konto istnieje", () => {
    expect(authError("invalid_credentials")).toMatch(/^Zły e-mail lub hasło/);
  });
  it("nieznany kod daje ogólny komunikat, a nie kod", () => {
    expect(authError("cos_nowego")).not.toContain("cos_nowego");
    expect(authError(undefined, "Zapas")).toBe("Zapas");
  });
  it("strona logowania ignoruje obce wartości z adresu", () => {
    expect(returnError("link")).not.toBe("");
    expect(returnError("<b>x</b>")).toBe("");
    expect(returnError(undefined)).toBe("");
  });
});

describe("nieudany powrót", () => {
  const go = (q: string) => failedReturn(new URLSearchParams(q));
  it("odróżnia rezygnację u Google od wygasłego linku", () => {
    expect(go("error=access_denied")).toBe("/login?error=google");
    expect(go("error=access_denied&error_code=otp_expired")).toBe("/login?error=link");
    expect(go("")).toBe("/login?error=link");
  });
  it("nigdy nie wyprowadza poza stronę logowania", () => {
    expect(go("error=x&next=https://zla.pl")).toBe("/login?error=google");
  });
});

describe("powtórzona rejestracja", () => {
  const created_at = "2026-12-29T20:00:00.000Z";
  it("wykrywa mail wysłany później niż powstało konto", () => {
    expect(repeatedSignup({ created_at, confirmation_sent_at: "2026-12-29T20:00:00.400Z" })).toBe(false);
    expect(repeatedSignup({ created_at, confirmation_sent_at: "2026-12-29T20:02:00.000Z" })).toBe(true);
  });
  it("nie dotyczy kont z Google, które nie dostały maila", () => {
    expect(repeatedSignup({ created_at })).toBe(false);
  });
});
