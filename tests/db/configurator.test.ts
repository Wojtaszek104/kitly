import { describe, expect, it } from "vitest";
import { useDatabase, type Client } from "./helpers";

const LAYOUT = JSON.stringify({ version: 1, blocks: [] });
const save = (c: Client) => c.rows("update media_kits set layout = $1", [LAYOUT]);
const use = (c: Client) => c.rows("update media_kits set template = 'wlasny'");

describe("konfigurator", () => {
  const db = useDatabase();
  const plan = (admin: string, id: string, days: number | null) =>
    db.as(admin, (c) => c.rows("select set_client_plan($1, $2)", [id, days]));
  const kit = (id: string) => db.admin.rows("select template, layout from media_kits where profile_id = $1", [id]);

  it("bez Premium nie zapisze układu, nawet z pominięciem aplikacji", async () => {
    const ola = await db.creator("ola");
    await expect(db.as(ola, save)).rejects.toThrow("premium_required");
    await expect(db.as(ola, use)).rejects.toThrow("premium_required");
    await expect(
      db.as(ola, (c) =>
        c.rows("insert into media_kits (profile_id, slug, layout) values ($1, 'x', $2)", [ola, LAYOUT]),
      ),
    ).rejects.toThrow("premium_required");
    // Gotowe szablony zostają darmowe.
    await db.as(ola, (c) => c.rows("update media_kits set template = 'minimal'"));
  });

  it("z Premium zapisuje i używa układu, ale tylko swojego", async () => {
    const admin = await db.staff("admin");
    const ola = await db.creator("ola");
    const kuba = await db.creator("kuba");
    await plan(admin, ola, 30);
    await db.as(ola, save);
    await db.as(ola, use);
    expect(await kit(ola)).toEqual([{ template: "wlasny", layout: { version: 1, blocks: [] } }]);
    expect(await kit(kuba)).toEqual([{ template: "karta", layout: null }]);
  });

  it("po wygaśnięciu Premium blokuje zmiany, ale pozwala wrócić do gotowego szablonu", async () => {
    const admin = await db.staff("admin");
    const ola = await db.creator("ola");
    await plan(admin, ola, 30);
    await db.as(ola, save);
    await db.as(ola, use);
    await db.admin.rows("update profiles set premium_until = now() - interval '1 minute' where id = $1", [ola]);

    await expect(db.as(ola, (c) => c.rows("update media_kits set layout = '{}'"))).rejects.toThrow("premium_required");
    await db.as(ola, (c) => c.rows("update media_kits set template = 'karta'"));
    expect(await kit(ola)).toMatchObject([{ template: "karta", layout: { version: 1 } }]);
  });

  it("nie ustawi własnego układu, gdy go nie ma, i nie przyjmie zbyt dużego", async () => {
    const admin = await db.staff("admin");
    const ola = await db.creator("ola");
    await plan(admin, ola, 30);
    await expect(db.as(ola, use)).rejects.toThrow("custom_needs_layout");
    const huge = JSON.stringify({ x: "a".repeat(100_001) });
    await expect(db.as(ola, (c) => c.rows("update media_kits set layout = $1", [huge]))).rejects.toThrow("layout_size");
  });

  it("Premium nadaje i odbiera tylko administrator, a zmiana trafia do historii", async () => {
    const admin = await db.staff("admin");
    const support = await db.staff("support");
    const ola = await db.creator("ola");
    await expect(plan(ola, ola, 30)).rejects.toThrow("not_allowed");
    await expect(plan(support, ola, 30)).rejects.toThrow("not_allowed");
    await expect(plan(admin, ola, 0)).rejects.toThrow("bad_period");

    await plan(admin, ola, 30);
    expect(await db.admin.value("select (premium_until - now())::text from profiles where id = $1", [ola])).toBe(
      "30 days",
    );
    await plan(admin, ola, null);
    expect(await db.admin.rows("select plan, premium_until from profiles where id = $1", [ola])).toEqual([
      { plan: "free", premium_until: null },
    ]);
    expect(await db.admin.rows("select from_plan, to_plan from plan_changes order by id")).toEqual([
      { from_plan: "free", to_plan: "premium" },
      { from_plan: "premium", to_plan: "free" },
    ]);
  });

  it("chętnych na Premium liczy raz na osobę, a liczbę widzi tylko administrator", async () => {
    const ola = await db.creator("ola");
    const join = (c: Client) =>
      c.rows("insert into feature_interest (profile_id, feature) values ($1, 'configurator')", [ola]);
    await db.as(ola, join);
    await expect(db.as(ola, join)).rejects.toThrow("feature_interest_once");
    await expect(db.as(ola, (c) => c.rows("select admin_interest()"))).rejects.toThrow("not_allowed");
    expect(await db.as(await db.staff("admin"), (c) => c.value("select admin_interest()"))).toBe(1);
  });
});
