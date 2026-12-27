import { describe, expect, it } from "vitest";
import type { ClientDetails, ClientList } from "@/lib/admin";
import { useDatabase, type Client } from "./helpers";

type Search = {
  q?: string;
  type?: string;
  plan?: string;
  state?: string;
  sort?: string;
  desc?: boolean;
  page?: number;
};

const search = (s: Search) => (c: Client) =>
  c.value<ClientList>("select admin_clients($1, $2, $3, $4, null, $5, $6, $7)", [
    s.q ?? "",
    s.type ?? null,
    s.plan ?? null,
    s.state ?? null,
    s.sort ?? null,
    s.desc ?? true,
    s.page ?? 1,
  ]);
const names = (l: ClientList) => l.rows.map((r) => r.name);

describe("role w zespole kitly", () => {
  const db = useDatabase();
  const setRole = (email: string, role: string | null) => (c: Client) =>
    c.rows("select set_staff_role($1, $2)", [email, role]);

  it("nadaje je tylko administrator", async () => {
    const admin = await db.staff("admin");
    const support = await db.staff("support");
    const ola = await db.creator("ola");
    const anna = await db.user("anna@example.com");

    for (const id of [ola, support]) {
      await expect(db.as(id, setRole("anna@example.com", "admin"))).rejects.toThrow("not_allowed");
    }
    await db.as(admin, setRole(" Anna@example.com ", "support"));
    expect(await db.as(anna, (c) => c.value("select my_staff_role()"))).toBe("support");

    await db.as(admin, setRole("anna@example.com", null));
    expect(await db.as(anna, (c) => c.value("select my_staff_role()"))).toBeNull();
  });

  it("administrator nie odbierze roli sam sobie", async () => {
    const admin = await db.user("szef@example.com");
    await db.admin.rows("insert into staff (user_id, role) values ($1, 'admin')", [admin]);
    await expect(db.as(admin, setRole("szef@example.com", null))).rejects.toThrow("own_role");
  });
});

describe("dostęp do panelu administratora", () => {
  const db = useDatabase();

  it.each([
    "select admin_clients('', null, null, null, null, null, true, 1)",
    "select admin_client(auth.uid())",
    "select open_account_view(auth.uid(), 'bug', '')",
    "select account_view(auth.uid())",
    "select admin_stats(30)",
    "select staff_team()",
  ])("zwykły klient nie wywoła: %s", async (sql) => {
    const ola = await db.creator("ola");
    await expect(db.as(ola, (c) => c.rows(sql))).rejects.toThrow("not_allowed");
  });

  it("biuro obsługi widzi klientów, ale nie statystyki i zespół", async () => {
    const support = await db.staff("support");
    await db.as(support, search({}));
    await expect(db.as(support, (c) => c.rows("select admin_stats(30)"))).rejects.toThrow("not_allowed");
    await expect(db.as(support, (c) => c.rows("select staff_team()"))).rejects.toThrow("not_allowed");
  });
});

describe("wyszukiwarka klientów", () => {
  const db = useDatabase();

  async function setup() {
    const ola = await db.creator("ola.gotuje", { name: "Ola Łącka", city: "Łódź" });
    await db.creator("kuba", { name: "Kuba Żak", city: "Kraków", isPublic: false });
    await db.company("Agencja Wisłok", "agency");
    await db.user("niedokonczony@example.com");
    await db.admin.rows(
      "insert into social_accounts (profile_id, platform, username) values ($1, 'instagram', 'kuchnia_oli')",
      [ola],
    );
    return db.staff("support");
  }

  it.each([
    ["bez polskich znaków", "lacka"],
    ["wielkimi literami i w innej kolejności", "ŁÓDŹ ola"],
    ["wklejony link do profilu", "https://kitly.pl/@ola.gotuje"],
    ["nick z @", "@ola.gotuje"],
    ["nazwa konta na Instagramie", "kuchnia_oli"],
  ])("znajduje: %s", async (_, q) => {
    const result = await db.as(await setup(), search({ q }));
    expect(names(result)).toEqual(["Ola Łącka"]);
    expect(result.similar).toBe(false);
  });

  it("przy literówce pokazuje podobnych i mówi o tym", async () => {
    const result = await db.as(await setup(), search({ q: "wislk" }));
    expect(names(result)).toEqual(["Agencja Wisłok"]);
    expect(result.similar).toBe(true);
  });

  it("znaki specjalne traktuje dosłownie", async () => {
    const staff = await setup();
    expect((await db.as(staff, search({ q: "%" }))).total).toBe(0);
    expect((await db.as(staff, search({ q: "'; drop table profiles; --" }))).total).toBe(0);
  });

  it("liczy typy i pomija pracowników kitly", async () => {
    const result = await db.as(await setup(), search({}));
    expect(result.total).toBe(4);
    expect(result.counts).toEqual({ creator: 2, agency: 1, none: 1 });
  });

  it("filtruje po typie i stanie profilu", async () => {
    const staff = await setup();
    expect(names(await db.as(staff, search({ type: "agency" })))).toEqual(["Agencja Wisłok"]);
    expect(names(await db.as(staff, search({ state: "draft" })))).toEqual(["Kuba Żak"]);
  });

  it("sortuje po nazwie i dzieli na strony po 50", async () => {
    const staff = await db.staff("support");
    for (let i = 1; i <= 60; i++) await db.creator(`tworca${i}`, { name: `Osoba ${String(i).padStart(2, "0")}` });
    const first = await db.as(staff, search({ sort: "name", desc: false }));
    const second = await db.as(staff, search({ sort: "name", desc: false, page: 2 }));
    expect(first.total).toBe(60);
    expect(names(first)[0]).toBe("Osoba 01");
    expect(names(first)).toHaveLength(50);
    expect(names(second)[0]).toBe("Osoba 51");
  });
});

describe("podgląd konta klienta", () => {
  const db = useDatabase();
  const open =
    (id: string, reason = "request") =>
    (c: Client) =>
      c.rows("select open_account_view($1, $2, 'zgłoszenie 12')", [id, reason]);
  const view = (id: string) => (c: Client) => c.value("select account_view($1)", [id]);

  it("działa dopiero po podaniu powodu i zostaje w dzienniku", async () => {
    const ola = await db.creator("ola");
    const support = await db.staff("support");
    expect(await db.as(support, view(ola))).toBeNull();
    await expect(db.as(support, open(ola, "ciekawość"))).rejects.toThrow("violates check constraint");

    await db.as(support, open(ola));
    expect(await db.as(support, view(ola))).toMatchObject({ profile: { handle: "ola" } });

    const card = await db.as(support, (c) => c.value<ClientDetails>("select admin_client($1)", [ola]));
    expect(card.account_views).toMatchObject([{ reason: "request", note: "zgłoszenie 12" }]);
  });

  it("jest osobisty: kolega z zespołu musi podać własny powód", async () => {
    const ola = await db.creator("ola");
    await db.as(await db.staff("support"), open(ola));
    expect(await db.as(await db.staff("support"), view(ola))).toBeNull();
  });

  it("kończy się po 30 minutach albo na żądanie", async () => {
    const ola = await db.creator("ola");
    const support = await db.staff("support");
    await db.as(support, open(ola));
    expect(await db.admin.value("select (expires_at - created_at)::text from account_views")).toBe("00:30:00");

    await db.admin.rows("update account_views set expires_at = now() - interval '1 second'");
    expect(await db.as(support, view(ola))).toBeNull();

    await db.as(support, open(ola));
    await db.as(support, (c) => c.rows("select close_account_view($1)", [ola]));
    expect(await db.as(support, view(ola))).toBeNull();
  });

  it("nie zdradza treści ani nadawców wiadomości", async () => {
    const ola = await db.creator("ola");
    const support = await db.staff("support");
    await db.sendMessage("ola", "tajny.nadawca@example.com", "Tajna treść wiadomości");
    await db.as(support, open(ola));

    const seen = JSON.stringify([
      await db.as(support, view(ola)),
      await db.as(support, (c) => c.value("select admin_client($1)", [ola])),
      await db.as(support, (c) => c.rows("select * from messages")),
    ]);
    expect(seen).not.toMatch(/tajn/i);
  });

  it("konta zespołu może oglądać tylko administrator", async () => {
    const wojtek = await db.creator("wojtek");
    await db.admin.rows("insert into staff (user_id, role) values ($1, 'admin')", [wojtek]);
    await expect(db.as(await db.staff("support"), open(wojtek))).rejects.toThrow("not_allowed");
    await db.as(await db.staff("admin"), open(wojtek));
  });
});

describe("statystyki serwisu", () => {
  const db = useDatabase();
  type Stats = {
    accounts: { now: number; before: number; total: number };
    premium: { now: number; before: number; lost: number; active: number };
    series: { creator: number; company: number; none: number }[];
    start: Record<string, number>;
  };
  const stats = async (days: number) =>
    db.as(await db.staff("admin"), (c) => c.value<Stats>("select admin_stats($1)", [days]));
  const joined = (id: string, daysAgo: number) =>
    db.admin.rows("update auth.users set created_at = now() - make_interval(days => $2) where id = $1", [id, daysAgo]);

  it("dzieli konta na ten i poprzedni okres", async () => {
    await db.creator("nowa");
    await db.user();
    await joined(await db.creator("poprzedni"), 10);
    await joined(await db.company("Dawna"), 40);

    const s = await stats(7);
    expect(s.accounts).toEqual({ now: 2, before: 1, total: 4 });
    expect(s.series).toHaveLength(7);
    expect(s.series.at(-1)).toMatchObject({ creator: 1, company: 0, none: 1 });
    expect(s.start).toMatchObject({ registered: 2, finished: 1, creators: 1, published: 1, contacted: 0 });
  });

  it.each([7, 30, 90, 365])("suma słupków zgadza się z liczbą nowych kont dla %i dni", async (days) => {
    for (const d of [0, 1, 6, 20, 80, 300]) await joined(await db.user(), d);
    const s = await stats(days);
    expect(s.series.reduce((sum, p) => sum + p.creator + p.company + p.none, 0)).toBe(s.accounts.now);
  });

  it("liczy rozpoczęte i zakończone subskrypcje z historii planów", async () => {
    const ola = await db.creator("ola");
    const kuba = await db.creator("kuba");
    await db.admin.rows("update profiles set plan = 'premium' where id in ($1, $2)", [ola, kuba]);
    await db.admin.rows("update profiles set plan = 'free' where id = $1", [kuba]);
    expect((await stats(30)).premium).toMatchObject({ now: 2, before: 0, lost: 1, active: 1 });
  });

  it("Premium po terminie nie liczy się jako aktywne", async () => {
    const ola = await db.creator("ola");
    await db.admin.rows(
      "update profiles set plan = 'premium', premium_until = now() - interval '1 day' where id = $1",
      [ola],
    );
    expect((await stats(30)).premium.active).toBe(0);
  });
});
