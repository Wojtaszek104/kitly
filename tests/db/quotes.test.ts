import { describe, expect, it } from "vitest";
import { useDatabase } from "./helpers";

describe("prośby o wycenę", () => {
  const db = useDatabase();
  const send = (email = "ola@example.com", url = "https://instagram.com/ola") =>
    db.as(null, (c) => c.rows("select request_quote('Ola', $1, $2, 'Marka chce trzy rolki.', '')", [email, url]));
  const count = (id: string) => db.as(id, (c) => c.value<number>("select count(*)::int from quote_requests"));

  it("wysyła gość, a czyta tylko obsługa", async () => {
    await send();
    expect(await count(await db.staff("support"))).toBe(1);
    expect(await count(await db.staff("admin"))).toBe(1);
    expect(await count(await db.creator("ola"))).toBe(0);
    expect(await count(await db.company("Firma"))).toBe(0);
  });

  it("ogranicza spam z jednego adresu", async () => {
    for (let i = 0; i < 3; i++) await send();
    await expect(send(" OLA@example.com ")).rejects.toThrow("rate_limit");
    await send("inna@example.com");
  });

  it("nie przyjmie linku, który uruchamia skrypt", async () => {
    await expect(send("ola@example.com", "javascript:alert(1)")).rejects.toThrow("violates check constraint");
  });

  it("obsługa oznacza i usuwa, ale nie zmienia treści, a twórca nie zrobi nic", async () => {
    await send();
    const ola = await db.creator("ola");
    await db.as(ola, (c) => c.rows("delete from quote_requests"));
    await db.as(ola, (c) => c.rows("update quote_requests set answered_at = now()"));
    expect(await db.admin.value("select count(*)::int from quote_requests where answered_at is null")).toBe(1);

    const anna = await db.staff("support");
    await db.as(anna, (c) => c.rows("update quote_requests set answered_at = now()"));
    expect(await db.admin.value("select count(*)::int from quote_requests where answered_at is null")).toBe(0);
    await expect(
      db.as(anna, (c) => c.rows("update quote_requests set note = 'Inna treść zgłoszenia'")),
    ).rejects.toThrow("permission denied");
    await db.as(anna, (c) => c.rows("delete from quote_requests"));
    expect(await count(anna)).toBe(0);
  });
});
