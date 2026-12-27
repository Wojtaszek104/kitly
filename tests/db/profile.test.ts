import { describe, expect, it } from "vitest";
import { useDatabase } from "./helpers";

describe("profil twórcy", () => {
  const db = useDatabase();

  it("szkic widzi tylko właściciel, opublikowany profil każdy", async () => {
    const ola = await db.creator("ola", { isPublic: false });
    await db.creator("kuba");
    const seen = (id: string | null) =>
      db.as(id, (c) => c.rows<{ handle: string }>("select handle from profiles order by handle"));

    expect((await seen(null)).map((r) => r.handle)).toEqual(["kuba"]);
    expect((await seen(ola)).map((r) => r.handle)).toEqual(["kuba", "ola"]);
  });

  it("nie da się zmienić cudzego profilu", async () => {
    const ola = await db.creator("ola");
    const kuba = await db.creator("kuba");
    await db.as(ola, (c) => c.rows("update profiles set display_name = 'Zmienione' where id = $1", [kuba]));
    expect(await db.admin.value("select display_name from profiles where id = $1", [kuba])).toBe("kuba");
  });

  it("nie da się samemu nadać sobie Premium", async () => {
    const id = await db.user();
    await db.as(id, (c) =>
      c.rows("insert into profiles (id, handle, display_name, plan) values ($1, 'ola', 'Ola', 'premium')", [id]),
    );
    expect(await db.admin.value("select plan from profiles where id = $1", [id])).toBe("free");

    await db.as(id, (c) => c.rows("update profiles set plan = 'premium', premium_until = now() + interval '1 year'"));
    expect(await db.admin.rows("select plan, premium_until from profiles where id = $1", [id])).toEqual([
      { plan: "free", premium_until: null },
    ]);
  });

  it("nowy profil dostaje jeden domyślny media kit z szablonem Karta", async () => {
    const id = await db.creator("ola");
    expect(await db.admin.rows("select template, is_default from media_kits where profile_id = $1", [id])).toEqual([
      { template: "karta", is_default: true },
    ]);
  });

  it("licznik wejść pomija właściciela i szkice", async () => {
    const ola = await db.creator("ola");
    const kit = await db.admin.value("select id from media_kits where profile_id = $1", [ola]);
    const visit = (who: string | null) => db.as(who, (c) => c.rows("select increment_view($1)", [kit]));

    await visit(null);
    await visit(null);
    await visit(ola);
    expect(await db.admin.value("select views from profile_views_daily where kit_id = $1", [kit])).toBe(2);

    await db.admin.rows("update profiles set is_public = false where id = $1", [ola]);
    await visit(null);
    expect(await db.admin.value("select views from profile_views_daily where kit_id = $1", [kit])).toBe(2);
  });

  const items = (n: number) =>
    JSON.stringify(
      Array.from({ length: n }, () => ({
        id: crypto.randomUUID(),
        title: "Rolka",
        price_type: "from",
        price_pln: 100,
        kind: "link",
        url: "https://example.com",
      })),
    );

  it("pilnuje limitu 5 pakietów i 6 prac w darmowym planie, a w Premium 50", async () => {
    const ola = await db.creator("ola");
    const save = (fn: string, n: number) => db.as(ola, (c) => c.rows(`select ${fn}($1)`, [items(n)]));

    await save("save_offers", 5);
    await expect(save("save_offers", 6)).rejects.toThrow("offer_limit");
    await save("save_portfolio", 6);
    await expect(save("save_portfolio", 7)).rejects.toThrow("portfolio_limit");

    await db.admin.rows("update profiles set plan = 'premium' where id = $1", [ola]);
    await save("save_portfolio", 50);
    await expect(save("save_portfolio", 51)).rejects.toThrow("portfolio_limit");
  });

  it("nie nadpisze cudzego pakietu, nawet znając jego id", async () => {
    const ola = await db.creator("ola");
    const kuba = await db.creator("kuba");
    const offer = await db.admin.value(
      "insert into offers (profile_id, title, price_pln) values ($1, 'Oryginał', 300) returning id",
      [kuba],
    );
    const attack = JSON.stringify([{ id: offer, title: "Podmiana", price_type: "from", price_pln: 1 }]);

    await expect(db.as(ola, (c) => c.rows("select save_offers($1)", [attack]))).rejects.toThrow("row-level security");
    expect(await db.admin.value("select title from offers where id = $1", [offer])).toBe("Oryginał");
  });

  it("odrzuca niebezpieczne linki w portfolio", async () => {
    const ola = await db.creator("ola");
    const attack = JSON.stringify([{ id: crypto.randomUUID(), kind: "link", url: "javascript:alert(1)" }]);
    await expect(db.as(ola, (c) => c.rows("select save_portfolio($1)", [attack]))).rejects.toThrow(
      "portfolio_url_http",
    );
  });
});
