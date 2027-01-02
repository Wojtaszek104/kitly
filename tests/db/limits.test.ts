import { describe, expect, it } from "vitest";
import { useDatabase } from "./helpers";

describe("limity przy omijaniu strony", () => {
  const db = useDatabase();

  it("gość nie ma prawa zapisu do żadnej tabeli", async () => {
    const rows = await db.admin.rows(`
      select c.relname, p from pg_class c, unnest(array['insert','update','delete','truncate']) p
      where c.relnamespace = 'public'::regnamespace and c.relkind = 'r' and has_table_privilege('anon', c.oid, p)`);
    expect(rows).toEqual([]);
  });

  it("nikt nie dopisze do nieużywanej tabeli wyliczeń", async () => {
    const id = await db.creator("ola");
    const sql = "insert into rate_calculations (platform, followers) values ('instagram', 1)";
    await expect(db.as(null, (c) => c.rows(sql))).rejects.toThrow("permission denied");
    await expect(db.as(id, (c) => c.rows(sql))).rejects.toThrow("permission denied");
  });

  const fill = (n: number) =>
    `insert into portfolio_items (profile_id, kind, url) select auth.uid(), 'link', 'https://x.pl/' || g from generate_series(1, ${n}) g`;

  it("portfolio: 6 pozycji w darmowym, 50 w Premium, także wprost przez API", async () => {
    const free = await db.creator("ola");
    await expect(db.as(free, (c) => c.rows(fill(7)))).rejects.toThrow("portfolio_limit");
    await db.as(free, (c) => c.rows(fill(6)));
    await expect(db.as(free, (c) => c.rows(fill(1)))).rejects.toThrow("portfolio_limit");

    const premium = await db.creator("ania");
    await db.admin.rows("update profiles set plan = 'premium' where id = $1", [premium]);
    await db.as(premium, (c) => c.rows(fill(50)));
    await expect(db.as(premium, (c) => c.rows(fill(1)))).rejects.toThrow("portfolio_limit");
  });

  it("zapis pełnej listy ofert nadal działa", async () => {
    const id = await db.creator("ola");
    const offers = Array.from({ length: 5 }, (_, i) => ({
      id: `00000000-0000-4000-8000-00000000000${i}`,
      title: `Pakiet ${i}`,
      description: "",
      price_pln: 100,
      price_type: "fixed",
    }));
    const save = () => db.as(id, (c) => c.rows("select save_offers($1)", [JSON.stringify(offers)]));
    await save();
    offers[0].title = "Zmieniony";
    await save();
    offers[4].id = "00000000-0000-4000-8000-000000000009";
    await save();
    expect(await db.admin.value("select count(*)::int from offers where profile_id = $1", [id])).toBe(5);
  });

  it.each([
    "update profiles set bio = repeat('a', 301)",
    "update profiles set display_name = repeat('a', 61)",
    "update profiles set avatar_url = 'javascript:alert(1)'",
    "update media_kits set theme = to_jsonb(repeat('a', 10001))",
  ])("odrzuca: %s", async (sql) => {
    const id = await db.creator("ola");
    await expect(
      db.as(id, (c) => c.rows(`${sql} where ${sql.includes("media_kits") ? "profile_id" : "id"} = auth.uid()`)),
    ).rejects.toThrow("violates check constraint");
  });

  it("zdjęcia: tylko do swojego folderu i do 100 MB", async () => {
    const id = await db.creator("ola");
    const other = await db.creator("ania");
    const upload = (folder: string) =>
      db.as(id, (c) =>
        c.rows("insert into storage.objects (bucket_id, name) values ('media', $1)", [`${folder}/a.jpg`]),
      );
    await upload(id);
    await expect(upload(other)).rejects.toThrow("row-level security");
    await db.admin.rows(
      "insert into storage.objects values ('media', $1, jsonb_build_object('size', 100 * 1024 * 1024))",
      [`${id}/duzy.jpg`],
    );
    await expect(upload(id)).rejects.toThrow("row-level security");
  });
});
