import { describe, expect, it } from "vitest";
import { useDatabase, type Client } from "./helpers";

describe("konta firm", () => {
  const db = useDatabase();

  it("jedno konto to albo twórca, albo firma", async () => {
    const ola = await db.creator("ola");
    await expect(db.as(ola, (c) => c.rows("select create_company('company', 'Firma Oli', '')"))).rejects.toThrow(
      "account_exists",
    );

    const firma = await db.company("Kawiarnia");
    await expect(
      db.as(firma, (c) =>
        c.rows("insert into profiles (id, handle, display_name) values ($1, 'kawiarnia', 'Kawiarnia')", [firma]),
      ),
    ).rejects.toThrow("row-level security");
  });

  it("firma widzi tylko siebie", async () => {
    const a = await db.company("Firma A");
    await db.company("Firma B");
    expect(await db.as(a, (c) => c.rows("select name from companies"))).toEqual([{ name: "Firma A" }]);
  });

  it("zmiana nazwy trafia też do wcześniejszych współprac", async () => {
    const firma = await db.company("Stara nazwa");
    const ola = await db.creator("ola");
    await db.collaborate(firma, "ola");
    await db.as(firma, (c) => c.rows("select update_company('Nowa nazwa', 'Rzeszów')"));
    expect(await db.as(ola, (c) => c.value("select company_name from collaborations"))).toBe("Nowa nazwa");
  });
});

describe("współprace", () => {
  const db = useDatabase();
  const setStatus = (id: string, status: string) => (c: Client) =>
    c.rows("select set_collaboration_status($1, $2)", [id, status]);
  const status = (id: string) => db.admin.value("select status from collaborations where id = $1", [id]);

  async function setup() {
    const firma = await db.company("Agencja Wisłok", "agency");
    const ola = await db.creator("ola");
    const id = await db.collaborate(firma, "ola", ["reel", "reel", "story"]);
    const item = await db.admin.value<string>(
      "select id from collaboration_items where collaboration_id = $1 limit 1",
      [id],
    );
    return { firma, ola, id, item };
  }

  it("widzą ją tylko obie strony", async () => {
    const { firma, ola } = await setup();
    const inna = await db.company("Inna");
    const kuba = await db.creator("kuba");
    const seen = (id: string) =>
      db.as(id, (c) =>
        c.rows(
          "select (select count(*)::int from collaborations) c, (select count(*)::int from collaboration_items) i",
        ),
      );

    expect(await seen(firma)).toEqual([{ c: 1, i: 3 }]);
    expect(await seen(ola)).toEqual([{ c: 1, i: 3 }]);
    expect(await seen(inna)).toEqual([{ c: 0, i: 0 }]);
    expect(await seen(kuba)).toEqual([{ c: 0, i: 0 }]);
  });

  it("dodaje ją tylko firma i tylko z opublikowanym twórcą", async () => {
    const ola = await db.creator("ola");
    await db.creator("szkic", { isPublic: false });
    const firma = await db.company("Firma");
    await expect(db.collaborate(ola, "ola")).rejects.toThrow("not_allowed");
    await expect(db.collaborate(firma, "szkic")).rejects.toThrow("creator_not_found");
  });

  it("wymaga od 1 do 30 publikacji", async () => {
    await db.creator("ola");
    const firma = await db.company("Firma");
    await expect(db.collaborate(firma, "ola", [])).rejects.toThrow("item_limit");
    await expect(db.collaborate(firma, "ola", Array(31).fill("reel"))).rejects.toThrow("item_limit");
    await db.collaborate(firma, "ola", Array(30).fill("reel"));
  });

  it("firma doda najwyżej 20 współprac dziennie", async () => {
    await db.creator("ola");
    const firma = await db.company("Firma");
    for (let i = 0; i < 20; i++) await db.collaborate(firma, "ola");
    await expect(db.collaborate(firma, "ola")).rejects.toThrow("rate_limit");
  });

  it("klienta zapisuje tylko agencja", async () => {
    await db.creator("ola");
    const agencja = await db.collaborate(await db.company("Agencja", "agency"), "ola");
    const firma = await db.collaborate(await db.company("Firma"), "ola");
    const client = (id: string) => db.admin.value("select client_name from collaborations where id = $1", [id]);
    expect(await client(agencja)).toBe("Klient");
    expect(await client(firma)).toBeNull();
  });

  it("przechodzi od zaproszenia przez zgodę twórcy do zakończenia przez firmę", async () => {
    const { firma, ola, id } = await setup();
    expect(await status(id)).toBe("invited");
    await db.as(ola, setStatus(id, "active"));
    await db.as(firma, setStatus(id, "done"));
    expect(await status(id)).toBe("done");
  });

  it("firma nie przyjmie zaproszenia za twórcę, a twórca nie zakończy współpracy", async () => {
    const { firma, ola, id } = await setup();
    await expect(db.as(firma, setStatus(id, "active"))).rejects.toThrow("not_allowed");
    await db.as(ola, setStatus(id, "active"));
    await expect(db.as(ola, setStatus(id, "done"))).rejects.toThrow("not_allowed");
    expect(await status(id)).toBe("active");
  });

  it("odrzuconej nie da się przywrócić", async () => {
    const { ola, id } = await setup();
    await db.as(ola, setStatus(id, "declined"));
    await expect(db.as(ola, setStatus(id, "active"))).rejects.toThrow("not_allowed");
  });

  it("firma wycofa zaproszenie, ale nie usunie trwającej współpracy", async () => {
    const { firma, ola, id } = await setup();
    const cancel = (c: Client) => c.rows("select cancel_collaboration($1)", [id]);
    await db.as(ola, setStatus(id, "active"));
    await expect(db.as(firma, cancel)).rejects.toThrow("not_allowed");

    const second = await db.collaborate(firma, "ola");
    await db.as(firma, (c) => c.rows("select cancel_collaboration($1)", [second]));
    expect(await status(second)).toBeUndefined();
  });

  it("wyniki wpisuje tylko twórca i dopiero po przyjęciu", async () => {
    const { firma, ola, id, item } = await setup();
    const save = (url: string, views: number) => (c: Client) =>
      c.rows("select save_collaboration_item($1, $2, $3)", [item, url, views]);
    const url = "https://www.instagram.com/reel/abc";

    await expect(db.as(ola, save(url, 100))).rejects.toThrow("not_allowed");
    await db.as(ola, setStatus(id, "active"));
    await expect(db.as(firma, save(url, 999_999))).rejects.toThrow("not_allowed");
    await expect(db.as(ola, save("javascript:alert(1)", 1))).rejects.toThrow("violates check constraint");
    await db.as(ola, save(url, 12_400));

    expect(
      await db.as(firma, (c) => c.rows("select url, views from collaboration_items where id = $1", [item])),
    ).toEqual([{ url, views: 12_400 }]);
  });
});
