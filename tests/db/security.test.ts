import { describe, expect, it } from "vitest";
import { useDatabase } from "./helpers";

// Te testy obejmują też tabele i funkcje, które dopiero powstaną.
// Jeśli któryś upadnie po dodaniu migracji, najpewniej brakuje RLS albo revoke.

/** Jedyne funkcje, które może wywołać ktoś bez konta. Dopisuj tu tylko świadomie. */
const PUBLIC_FUNCTIONS = ["increment_view", "request_quote", "send_message"];

describe("zabezpieczenia całej bazy", () => {
  const db = useDatabase();

  it("każda tabela ma włączone RLS", async () => {
    const open = await db.admin.rows("select tablename from pg_tables where schemaname = 'public' and not rowsecurity");
    expect(open).toEqual([]);
  });

  it("gość wywoła tylko funkcje z listy publicznych", async () => {
    const rows = await db.admin.rows<{ name: string }>(`
      select p.proname as name from pg_proc p
      where p.pronamespace = 'public'::regnamespace and p.prorettype <> 'trigger'::regtype
        and has_function_privilege('anon', p.oid, 'execute') order by 1`);
    expect(rows.map((r) => r.name)).toEqual(PUBLIC_FUNCTIONS);
  });

  it("funkcje z podwyższonymi uprawnieniami mają stały search_path", async () => {
    const rows = await db.admin.rows(`
      select proname from pg_proc where pronamespace = 'public'::regnamespace and prosecdef
        and not exists (select 1 from unnest(proconfig) c where c like 'search_path=%')`);
    expect(rows).toEqual([]);
  });

  it.each(["messages", "staff", "companies", "collaborations", "account_views", "billing", "quote_requests"])(
    "gość nie odczyta tabeli %s",
    async (table) => {
      await expect(db.as(null, (c) => c.rows(`select * from ${table}`))).rejects.toThrow("permission denied");
    },
  );

  it.each([
    "insert into staff (user_id, role) values (auth.uid(), 'admin')",
    "insert into companies (kind, name) values ('company', 'Firma')",
    "update collaborations set price_pln = 1",
    "insert into plan_changes (profile_id, from_plan, to_plan) values (auth.uid(), 'free', 'premium')",
    "delete from account_views",
  ])("zalogowany nie ominie funkcji: %s", async (sql) => {
    const id = await db.creator("ola");
    await expect(db.as(id, (c) => c.rows(sql))).rejects.toThrow("permission denied");
  });
});
