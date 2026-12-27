-- Role kont (twórca, firma, agencja, obsługa kitly) i współprace.
-- Twórca = ma wiersz w profiles. Firma/agencja = należy do companies. Obsługa = ma wiersz w staff.

-- ========== FIRMY I AGENCJE ==========
create table companies (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('company', 'agency')),
  name text not null check (char_length(name) between 2 and 80),
  city text check (char_length(city) <= 60),
  created_at timestamptz not null default now()
);

-- Osobna tabela, żeby firma mogła mieć później kilku pracowników. Jedna osoba = jedna firma.
create table company_members (
  user_id uuid primary key references auth.users on delete cascade,
  company_id uuid not null references companies on delete cascade,
  role text not null default 'owner' check (role in ('owner', 'member')),
  created_at timestamptz not null default now()
);
create index company_members_company on company_members (company_id);

-- ========== OBSŁUGA KITLY ==========
create table staff (
  user_id uuid primary key references auth.users on delete cascade,
  role text not null check (role in ('support', 'admin')),
  created_at timestamptz not null default now()
);

-- ========== WSPÓŁPRACE ==========
-- Nazwy są zapisane w chwili dodania, więc żadna strona nie potrzebuje dostępu do konta drugiej.
create table collaborations (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references companies on delete cascade,
  profile_id uuid not null references profiles on delete cascade,
  company_name text not null,
  creator_name text not null,
  creator_handle text not null,
  client_name text check (char_length(client_name) <= 80),
  title text not null check (char_length(title) between 3 and 100),
  price_pln int check (price_pln between 0 and 1000000),
  due_date date,
  status text not null default 'invited' check (status in ('invited', 'active', 'declined', 'done')),
  created_at timestamptz not null default now()
);
create index collaborations_company on collaborations (company_id, created_at desc);
create index collaborations_profile on collaborations (profile_id, created_at desc);

create table collaboration_items (
  id uuid primary key default gen_random_uuid(),
  collaboration_id uuid not null references collaborations on delete cascade,
  kind text not null check (kind in ('reel', 'story', 'post', 'tiktok', 'youtube')),
  url text check (url ~* '^https?://' and char_length(url) <= 500),
  views int check (views >= 0),
  updated_at timestamptz,
  sort smallint not null default 0
);
create index collaboration_items_parent on collaboration_items (collaboration_id, sort);

-- ========== KTO JEST KIM ==========
create function my_company() returns uuid language sql stable security definer set search_path = public as $$
  select company_id from company_members where user_id = auth.uid()
$$;
create function my_staff_role() returns text language sql stable security definer set search_path = public as $$
  select role from staff where user_id = auth.uid()
$$;

-- ========== RLS: z aplikacji można tylko czytać swoje. Zapis wyłącznie przez funkcje niżej. ==========
alter table companies enable row level security;
alter table company_members enable row level security;
alter table staff enable row level security;
alter table collaborations enable row level security;
alter table collaboration_items enable row level security;

create policy "own company" on companies for select to authenticated using (id = (select my_company()));
create policy "own membership" on company_members for select to authenticated using (user_id = (select auth.uid()));
create policy "own staff role" on staff for select to authenticated using (user_id = (select auth.uid()));
create policy "both sides read" on collaborations for select to authenticated
  using (profile_id = (select auth.uid()) or company_id = (select my_company()));
create policy "both sides read items" on collaboration_items for select to authenticated
  using (exists (select 1 from collaborations c where c.id = collaboration_id));

revoke all on companies, company_members, staff, collaborations, collaboration_items from anon, authenticated;
grant select on companies, company_members, staff, collaborations, collaboration_items to authenticated;

-- Jedno konto to albo twórca, albo firma.
drop policy "own profile insert" on profiles;
create policy "own profile insert" on profiles for insert to authenticated
  with check (auth.uid() = id and my_company() is null);

-- ========== DZIAŁANIA FIRMY ==========
create function create_company(p_kind text, p_name text, p_city text) returns void
language plpgsql security definer set search_path = public as $$
declare v_id uuid;
begin
  if auth.uid() is null then raise exception 'not_allowed'; end if;
  if my_company() is not null or exists (select 1 from profiles where id = auth.uid()) then
    raise exception 'account_exists';
  end if;
  insert into companies (kind, name, city) values (p_kind, trim(p_name), nullif(trim(p_city), '')) returning id into v_id;
  insert into company_members (user_id, company_id) values (auth.uid(), v_id);
end $$;

create function update_company(p_name text, p_city text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from company_members where user_id = auth.uid() and role = 'owner') then
    raise exception 'not_allowed';
  end if;
  update companies set name = trim(p_name), city = nullif(trim(p_city), '') where id = my_company();
  update collaborations set company_name = trim(p_name) where company_id = my_company();
end $$;

create function create_collaboration(
  p_handle text, p_title text, p_client text, p_price int, p_due date, p_kinds text[]
) returns uuid language plpgsql security definer set search_path = public as $$
declare v_company companies; v_creator profiles; v_id uuid;
begin
  select * into v_company from companies where id = my_company();
  if v_company.id is null then raise exception 'not_allowed'; end if;
  select * into v_creator from profiles where handle = p_handle and is_public;
  if v_creator.id is null then raise exception 'creator_not_found'; end if;
  if coalesce(cardinality(p_kinds), 0) not between 1 and 30 then raise exception 'item_limit'; end if;
  if (select count(*) from collaborations where company_id = v_company.id and created_at > now() - interval '1 day') >= 20
  then raise exception 'rate_limit'; end if;

  insert into collaborations (company_id, profile_id, company_name, creator_name, creator_handle, client_name, title, price_pln, due_date)
  values (v_company.id, v_creator.id, v_company.name, v_creator.display_name, v_creator.handle,
          case when v_company.kind = 'agency' then nullif(trim(p_client), '') end, trim(p_title), p_price, p_due)
  returning id into v_id;
  insert into collaboration_items (collaboration_id, kind, sort)
  select v_id, k, (n - 1)::smallint from unnest(p_kinds) with ordinality as t(k, n);
  return v_id;
end $$;

-- Twórca przyjmuje lub odrzuca zaproszenie, firma zamyka trwającą współpracę.
create function set_collaboration_status(p_id uuid, p_status text) returns void
language plpgsql security definer set search_path = public as $$
begin
  update collaborations set status = p_status
  where id = p_id and (
    (profile_id = auth.uid() and status = 'invited' and p_status in ('active', 'declined'))
    or (company_id = my_company() and status = 'active' and p_status = 'done'));
  if not found then raise exception 'not_allowed'; end if;
end $$;

-- Firma może wycofać zaproszenie, którego twórca jeszcze nie przyjął.
create function cancel_collaboration(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  delete from collaborations where id = p_id and company_id = my_company() and status in ('invited', 'declined');
  if not found then raise exception 'not_allowed'; end if;
end $$;

-- ========== DZIAŁANIA TWÓRCY ==========
create function save_collaboration_item(p_id uuid, p_url text, p_views int) returns void
language plpgsql security definer set search_path = public as $$
begin
  update collaboration_items i set url = nullif(trim(p_url), ''), views = p_views, updated_at = now()
  from collaborations c
  where i.id = p_id and c.id = i.collaboration_id and c.profile_id = auth.uid() and c.status in ('active', 'done');
  if not found then raise exception 'not_allowed'; end if;
end $$;

-- ========== OBSŁUGA ==========
create function staff_accounts(p_query text)
returns table (kind text, name text, handle text, email text, city text, is_public boolean, created_at timestamptz)
language plpgsql stable security definer set search_path = public as $$
declare q text := lower(trim(coalesce(p_query, '')));
begin
  if my_staff_role() is null then raise exception 'not_allowed'; end if;
  return query
  select a.* from (
    select 'creator', p.display_name, p.handle, u.email::text, p.city, p.is_public, p.created_at
    from profiles p join auth.users u on u.id = p.id
    union all
    select c.kind, c.name, null, u.email::text, c.city, null::boolean, c.created_at
    from companies c join company_members m on m.company_id = c.id join auth.users u on u.id = m.user_id
  ) as a(kind, name, handle, email, city, is_public, created_at)
  where q = '' or position(q in lower(concat_ws(' ', a.name, a.handle, a.email))) > 0
  order by a.created_at desc limit 50;
end $$;

create function staff_collaborations(p_query text)
returns table (id uuid, title text, company_name text, creator_handle text, status text, created_at timestamptz)
language plpgsql stable security definer set search_path = public as $$
declare q text := lower(trim(coalesce(p_query, '')));
begin
  if my_staff_role() is null then raise exception 'not_allowed'; end if;
  return query
  select c.id, c.title, c.company_name, c.creator_handle, c.status, c.created_at from collaborations c
  where q = '' or position(q in lower(concat_ws(' ', c.title, c.company_name, c.creator_name, c.creator_handle))) > 0
  order by c.created_at desc limit 50;
end $$;

create function staff_team() returns table (user_id uuid, email text, role text)
language plpgsql stable security definer set search_path = public as $$
begin
  if my_staff_role() is distinct from 'admin' then raise exception 'not_allowed'; end if;
  return query select s.user_id, u.email::text, s.role from staff s join auth.users u on u.id = s.user_id order by s.created_at;
end $$;

-- Tylko administrator. p_role = null odbiera rolę. Własnej roli nie można zmienić, żeby się nie odciąć.
create function set_staff_role(p_email text, p_role text) returns void
language plpgsql security definer set search_path = public as $$
declare v_user uuid;
begin
  if my_staff_role() is distinct from 'admin' then raise exception 'not_allowed'; end if;
  select u.id into v_user from auth.users u where lower(u.email) = lower(trim(p_email));
  if v_user is null then raise exception 'user_not_found'; end if;
  if v_user = auth.uid() then raise exception 'own_role'; end if;
  if p_role is null then
    delete from staff where user_id = v_user;
  else
    insert into staff (user_id, role) values (v_user, p_role) on conflict (user_id) do update set role = excluded.role;
  end if;
end $$;

-- Funkcje dostępne tylko dla zalogowanych. Każda sama sprawdza rolę.
do $$
declare f text;
begin
  foreach f in array array[
    'my_company()', 'my_staff_role()', 'create_company(text,text,text)', 'update_company(text,text)',
    'create_collaboration(text,text,text,int,date,text[])', 'set_collaboration_status(uuid,text)',
    'cancel_collaboration(uuid)', 'save_collaboration_item(uuid,text,int)', 'staff_accounts(text)',
    'staff_collaborations(text)', 'staff_team()', 'set_staff_role(text,text)'
  ] loop
    execute format('revoke execute on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end $$;
