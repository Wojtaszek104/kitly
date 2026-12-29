import { describe, expect, it } from "vitest";
import {
  collaborationItemSchema,
  collaborationSchema,
  contactSchema,
  offersSchema,
  parseItemCounts,
  parsePlatforms,
  portfolioSchema,
  quoteRequestSchema,
} from "./validation";

const form = (values: Record<string, string>) => {
  const fd = new FormData();
  for (const [k, v] of Object.entries(values)) fd.set(k, v);
  return fd;
};
const id = crypto.randomUUID();

describe("platformy", () => {
  it("czyta liczby tak, jak ludzie je wpisują", () => {
    const { rows, error } = parsePlatforms(
      form({ "instagram.username": "@ola.gotuje", "instagram.followers": "8 400", "instagram.engagementRate": "4,8" }),
    );
    expect(error).toBeUndefined();
    expect(rows).toMatchObject([
      { platform: "instagram", username: "ola.gotuje", followers: 8400, engagement_rate: 4.8, avg_views: null },
    ]);
  });

  it("pomija platformy bez nazwy konta, ale wymaga przynajmniej jednej", () => {
    expect(parsePlatforms(form({ "tiktok.followers": "100" })).error).toBe("Uzupełnij przynajmniej jedną platformę.");
  });

  it("mówi, na której platformie jest błąd", () => {
    expect(parsePlatforms(form({ "tiktok.username": "ola" })).error).toBe("TikTok: podaj liczbę obserwujących.");
    expect(parsePlatforms(form({ "youtube.username": "ola", "youtube.followers": "dużo" })).error).toMatch(
      /^YouTube: /,
    );
    expect(parsePlatforms(form({ "youtube.username": "ola", "youtube.followers": "-5" })).error).toMatch(/^YouTube: /);
  });
});

describe("oferta", () => {
  const offer = (o: object) =>
    offersSchema.safeParse([{ id, title: "Rolka", description: "", priceType: "from", price: "350", ...o }]).success;

  it("wymaga ceny, chyba że to barter", () => {
    expect(offer({})).toBe(true);
    expect(offer({ price: "" })).toBe(false);
    expect(offer({ price: "0" })).toBe(false);
    expect(offer({ price: "", priceType: "barter" })).toBe(true);
  });
});

describe("linki", () => {
  it.each(["javascript:alert(1)", "ftp://example.com", "instagram.com/reel/abc", ""])(
    "portfolio odrzuca „%s”",
    (url) => {
      expect(portfolioSchema.safeParse([{ id, kind: "link", url, brandName: "" }]).success).toBe(false);
    },
  );

  it("wynik współpracy może nie mieć linku, bo stories znikają", () => {
    expect(collaborationItemSchema.parse({ id, url: "", views: "2 100" })).toEqual({ id, url: "", views: 2100 });
    expect(collaborationItemSchema.safeParse({ id, url: "javascript:alert(1)", views: "" }).success).toBe(false);
  });
});

describe("nowa współpraca", () => {
  const base = { handle: "ola.gotuje", title: "Otwarcie", client: "", price: "", due: "" };

  it.each(["ola.gotuje", "@ola.gotuje", "https://briefkit.pl/@ola.gotuje", " Ola.Gotuje "])(
    "rozpoznaje twórcę z „%s”",
    (handle) => {
      expect(collaborationSchema.parse({ ...base, handle }).handle).toBe("ola.gotuje");
    },
  );

  it("odróżnia cenę do ustalenia od barteru", () => {
    expect(collaborationSchema.parse(base).price).toBeNull();
    expect(collaborationSchema.parse({ ...base, price: "0" }).price).toBe(0);
    expect(collaborationSchema.parse({ ...base, price: "1 200" }).price).toBe(1200);
  });

  it.each(["sto", "-5", "12,50", "1000001"])("odrzuca cenę „%s”", (price) => {
    expect(collaborationSchema.safeParse({ ...base, price }).success).toBe(false);
  });

  it("zamienia liczbę sztuk na listę publikacji", () => {
    expect(parseItemCounts(form({ "count.reel": "2", "count.story": "1" }))).toEqual({
      kinds: ["reel", "reel", "story"],
    });
    expect(parseItemCounts(form({ "count.reel": "abc", "count.post": "-3" })).error).toBe(
      "Dodaj przynajmniej jedną publikację.",
    );
    expect(parseItemCounts(form({ "count.reel": "999999999" })).error).toMatch(/do 30/);
  });
});

describe("formularz kontaktowy", () => {
  const base = {
    handle: "ola",
    name: "Kawiarnia",
    email: "a@b.pl",
    offer: "",
    body: "Dzień dobry, piszę w sprawie rolki.",
  };

  it("przepuszcza poprawną wiadomość i odrzuca niepełne", () => {
    expect(contactSchema.safeParse(base).success).toBe(true);
    expect(contactSchema.safeParse({ ...base, email: "zly@adres" }).success).toBe(false);
    expect(contactSchema.safeParse({ ...base, body: "   Hej     " }).success).toBe(false);
  });
});

describe("prośba o wycenę", () => {
  const ok = {
    name: "Ola",
    email: " ola@example.com ",
    url: "instagram.com/ola",
    note: "Trzy rolki dla marki.",
    estimate: "",
  };

  it("dopisuje https i przycina e-mail", () => {
    expect(quoteRequestSchema.parse(ok)).toMatchObject({ url: "https://instagram.com/ola", email: "ola@example.com" });
  });

  it.each(["javascript:alert(1)", "@ola", "ftp://a.pl", ""])("odrzuca link „%s”", (url) => {
    expect(quoteRequestSchema.safeParse({ ...ok, url }).success).toBe(false);
  });
});
