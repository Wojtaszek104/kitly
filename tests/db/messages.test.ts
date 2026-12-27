import { describe, expect, it } from "vitest";
import { useDatabase } from "./helpers";

describe("wiadomości od marek", () => {
  const db = useDatabase();
  const count = (id: string) => db.as(id, (c) => c.value<number>("select count(*)::int from messages"));

  it("czyta je tylko adresat", async () => {
    const ola = await db.creator("ola");
    const kuba = await db.creator("kuba");
    await db.sendMessage("ola");
    expect(await count(ola)).toBe(1);
    expect(await count(kuba)).toBe(0);
  });

  it("nie można napisać do szkicu ani nieistniejącego profilu", async () => {
    await db.creator("ola", { isPublic: false });
    await expect(db.sendMessage("ola")).rejects.toThrow("profile_not_found");
    await expect(db.sendMessage("nikt")).rejects.toThrow("profile_not_found");
  });

  it("jeden adres wyśle najwyżej 3 wiadomości dziennie do tego samego twórcy", async () => {
    await db.creator("ola");
    await db.creator("kuba");
    for (let i = 0; i < 3; i++) await db.sendMessage("ola");

    // Wielkość liter i spacje nie pomagają obejść limitu.
    await expect(db.sendMessage("ola", " MARKA@example.com ")).rejects.toThrow("rate_limit");
    await db.sendMessage("ola", "inna@example.com");
    await db.sendMessage("kuba");
  });

  it("po dobie limit się odnawia", async () => {
    await db.creator("ola");
    for (let i = 0; i < 3; i++) await db.sendMessage("ola");
    await db.admin.rows("update messages set created_at = now() - interval '25 hours'");
    await db.sendMessage("ola");
  });

  it("jeden profil przyjmie najwyżej 50 wiadomości dziennie", async () => {
    await db.creator("ola");
    for (let i = 0; i < 50; i++) await db.sendMessage("ola", `marka${i}@example.com`);
    await expect(db.sendMessage("ola", "marka50@example.com")).rejects.toThrow("rate_limit");
  });

  it("odrzuca zły e-mail i zbyt krótką treść", async () => {
    await db.creator("ola");
    await expect(db.sendMessage("ola", "to nie mail")).rejects.toThrow("violates check constraint");
    await expect(db.sendMessage("ola", "marka@example.com", "Hej")).rejects.toThrow("violates check constraint");
  });

  it("twórca oznaczy ją jako przeczytaną i usunie, ale nie zmieni treści", async () => {
    const ola = await db.creator("ola");
    await db.sendMessage("ola");
    await db.as(ola, (c) => c.rows("update messages set read_at = now()"));
    await expect(db.as(ola, (c) => c.rows("update messages set body = 'Podmieniona treść'"))).rejects.toThrow(
      "permission denied",
    );
    await db.as(ola, (c) => c.rows("delete from messages"));
    expect(await count(ola)).toBe(0);
  });

  it("nikt nie usunie cudzej wiadomości", async () => {
    const ola = await db.creator("ola");
    const kuba = await db.creator("kuba");
    await db.sendMessage("ola");
    await db.as(kuba, (c) => c.rows("delete from messages"));
    expect(await count(ola)).toBe(1);
  });
});
