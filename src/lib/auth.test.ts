import { describe, expect, it } from "vitest";
import { afterSecondStep, authError, failedReturn, newPasswordError, repeatedSignup, returnError } from "./auth";

describe("nowe hasło", () => {
  const check = (v: string) => newPasswordError(v, v);
  it("przyjmuje hasło spełniające zasady, także z polskimi literami", () => {
    expect(check("Rower!77")).toBe("");
    expect(check("Żółw żuje?")).toBe("");
  });
  it.each([
    ["Rower!7", "8 znaków"],
    ["rower!77", "duża litera"],
    ["ROWER!77", "mała litera"],
    ["Rower777", "znak specjalny"],
    ["Rower 777", "znak specjalny"],
  ])("odrzuca %s", (v, reason) => {
    expect(check(v)).toContain(reason);
  });
  it("wymienia wszystko, czego brakuje, za jednym razem", () => {
    expect(check("abc")).toMatch(/8 znaków.*duża litera.*znak specjalny/);
  });
  it("wymaga powtórzenia tego samego hasła", () => {
    expect(newPasswordError("Rower!77", "Rower!78")).toBe("Hasła nie są takie same.");
    expect(newPasswordError("Rower!77", "")).toBe("Hasła nie są takie same.");
  });
  it("liczy bajty, bo baza ucina hasło po 72", () => {
    expect(check("Aa!" + "a".repeat(69))).toBe("");
    expect(check("Aa!" + "a".repeat(70))).toMatch(/za długie/);
    expect(check("Aa!" + "ż".repeat(35))).toMatch(/za długie/);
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

it("po kodzie z aplikacji można trafić tylko w znane miejsca", () => {
  expect(afterSecondStep("haslo")).toBe("/nowe-haslo");
  for (const next of [undefined, "https://zla.pl", "//zla.pl", ["haslo"]]) expect(afterSecondStep(next)).toBe("/admin");
});
