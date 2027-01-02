import { describe, expect, it } from "vitest";
import { useDatabase } from "./helpers";

describe("weryfikacja dwuetapowa obsługi", () => {
  const db = useDatabase();

  it.each(["admin", "support"] as const)("rola %s działa dopiero po podaniu kodu", async (role) => {
    const id = await db.staff(role);
    const mine = (aal: "aal1" | "aal2") => db.as(id, (c) => c.value("select my_staff_role()"), aal);
    expect(await mine("aal1")).toBeNull();
    expect(await mine("aal2")).toBe(role);
  });

  it.each([
    "select admin_client(gen_random_uuid())",
    "select admin_stats(30)",
    "select * from staff_team()",
    "select set_staff_role('ktos@example.com', 'admin')",
  ])("samo hasło administratora nie wystarczy: %s", async (sql) => {
    const id = await db.staff("admin");
    await expect(db.as(id, (c) => c.rows(sql), "aal1")).rejects.toThrow("not_allowed");
  });

  it("samo hasło nie pokaże próśb o wycenę ani nie nada sobie Premium", async () => {
    const id = await db.creator("szefowa");
    await db.admin.rows("insert into staff (user_id, role) values ($1, 'admin')", [id]);
    await db.as(null, (c) =>
      c.rows("select request_quote('Ola', 'ola@example.com', 'https://x.pl', 'Proszę o wycenę', '')"),
    );
    const seen = (aal: "aal1" | "aal2") => db.as(id, (c) => c.value("select count(*)::int from quote_requests"), aal);
    expect(await seen("aal1")).toBe(0);
    expect(await seen("aal2")).toBe(1);

    await db.as(id, (c) => c.rows("update profiles set plan = 'premium' where id = auth.uid()"), "aal1");
    expect(await db.admin.value("select plan from profiles where id = $1", [id])).toBe("free");
  });

  it("obsługa nadal widzi, że ma rolę, żeby strona mogła poprosić o kod", async () => {
    const id = await db.staff("admin");
    expect(await db.as(id, (c) => c.value("select role from staff"), "aal1")).toBe("admin");
  });
});
