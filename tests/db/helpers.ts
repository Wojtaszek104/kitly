import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { pg_trgm } from "@electric-sql/pglite/contrib/pg_trgm";
import { afterAll, afterEach, beforeAll, beforeEach } from "vitest";

const MIGRATIONS = join(process.cwd(), "supabase/migrations");

type Row = Record<string, unknown>;
export type Client = {
  /** Zapytanie, które widzi tylko pierwszą kolumnę pierwszego wiersza. */
  value: <T = unknown>(sql: string, params?: unknown[]) => Promise<T>;
  rows: <T = Row>(sql: string, params?: unknown[]) => Promise<T[]>;
};

/**
 * Prawdziwy Postgres w pamięci z wszystkimi migracjami z repo, więc nowa migracja jest testowana sama z siebie.
 * Każdy test działa w transakcji, która na końcu się cofa: testy nie wpływają na siebie.
 */
export function useDatabase() {
  let pg: PGlite;

  beforeAll(async () => {
    pg = await PGlite.create({ extensions: { pg_trgm } });
    await pg.exec(readFileSync(join(process.cwd(), "tests/db/supabase-stub.sql"), "utf8"));
    for (const file of readdirSync(MIGRATIONS).sort()) {
      await pg.exec(readFileSync(join(MIGRATIONS, file), "utf8"));
    }
  });
  afterAll(() => pg?.close());
  beforeEach(() => pg.exec("begin"));
  afterEach(() => pg.exec("rollback"));

  const client: Client = {
    rows: async (sql, params) => (await pg.query(sql, params)).rows as never,
    value: async (sql, params) => Object.values((await pg.query<Row>(sql, params)).rows[0] ?? {})[0] as never,
  };

  /** Wykonuje zapytania tak, jak przyszłyby z przeglądarki danej osoby. Bez id: gość. Domyślnie po podaniu kodu z aplikacji (aal2). */
  async function as<T>(
    userId: string | null,
    run: (c: Client) => Promise<T>,
    aal: "aal1" | "aal2" = "aal2",
  ): Promise<T> {
    const role = userId ? "authenticated" : "anon";
    await pg.exec("savepoint act");
    try {
      await pg.query("select set_config('request.jwt.claims', $1, true)", [
        JSON.stringify({ sub: userId ?? "", role, aal }),
      ]);
      await pg.exec(`set local role ${role}`);
      const result = await run(client);
      await pg.exec("reset role; set local request.jwt.claims = ''");
      return result;
    } catch (error) {
      await pg.exec("rollback to savepoint act");
      throw error;
    }
  }

  let n = 0;
  const user = (email = `osoba${++n}@example.com`) =>
    client.value<string>("insert into auth.users (email) values ($1) returning id", [email]);

  return {
    /** Pełny dostęp, tylko do przygotowania danych i sprawdzenia wyniku. */
    admin: client,
    as,
    user,

    async creator(handle: string, { isPublic = true, name = handle, city = null as string | null } = {}) {
      const id = await user();
      await client.rows(
        "insert into profiles (id, handle, display_name, is_public, city) values ($1, $2, $3, $4, $5)",
        [id, handle, name, isPublic, city],
      );
      return id;
    },

    async company(name: string, kind: "company" | "agency" = "company") {
      const id = await user();
      await as(id, (c) => c.rows("select create_company($1, $2, '')", [kind, name]));
      return id;
    },

    async staff(role: "support" | "admin") {
      const id = await user();
      await client.rows("insert into staff (user_id, role) values ($1, $2)", [id, role]);
      return id;
    },

    collaborate: (companyUser: string, handle: string, kinds = ["reel"], price: number | null = 500) =>
      as(companyUser, (c) =>
        c.value<string>("select create_collaboration($1, 'Otwarcie ogródka', 'Klient', $2, null, $3)", [
          handle,
          price,
          kinds,
        ]),
      ),

    sendMessage: (handle: string, email = "marka@example.com", body = "Dzień dobry, szukamy twórcy.") =>
      as(null, (c) => c.rows("select send_message($1, 'Kawiarnia', $2, null, $3)", [handle, email, body])),
  };
}
