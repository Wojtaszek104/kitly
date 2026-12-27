-- Panel administratora: wyszukiwarka klientów, statystyki serwisu i podgląd konta z dziennikiem wejść.

create schema if not exists extensions;
create extension if not exists pg_trgm with schema extensions; -- wyszukiwanie mimo literówek

-- ========== DZIENNIKI ==========
-- Historia planów. Bez niej nie da się policzyć nowych i utraconych subskrypcji w czasie.
create table plan_changes (
  id bigint generated always as identity primary key,
  profile_id uuid not null references profiles on delete cascade,
  from_plan plan not null,
  to_plan plan not null,
  created_at timestamptz not null default now()
);
create index plan_changes_time on plan_changes (created_at);
create index plan_changes_profile on plan_changes (profile_id);

create function log_plan_change() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into plan_changes (profile_id, from_plan, to_plan) values (new.id, old.plan, new.plan);
  return new;
end $$;
create trigger profiles_plan_history after update of plan on profiles
for each row when (old.plan is distinct from new.plan) execute function log_plan_change();

-- Kto z obsługi oglądał czyje konto i po co. Nikt nie zmieni ani nie usunie wpisu z aplikacji.
create table account_views (
  id uuid primary key default gen_random_uuid(),
  staff_id uuid references auth.users on delete set null,
  staff_email text not null,
  client_id uuid not null references auth.users on delete cascade,
  reason text not null check (reason in ('request', 'bug', 'verification')),
  note text check (char_length(note) <= 300),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '30 minutes'
);
create index account_views_client on account_views (client_id, created_at desc);
create index account_views_staff on account_views (staff_id);

alter table plan_changes enable row level security;
alter table account_views enable row level security;
revoke all on plan_changes, account_views from anon, authenticated;

-- ========== WYSZUKIWARKA ==========
-- „Łódź” i „lodz” to dla wyszukiwarki to samo.
create function fold(t text) returns text language sql immutable parallel safe set search_path = public as $$
  select translate(lower(coalesce(t, '')), 'ąćęłńóśźż', 'acelnoszz')
$$;

-- Jeden wiersz na klienta. Pracownicy kitly bez profilu i firmy nie są klientami.
create function client_rows() returns table (
  id uuid, type text, name text, handle text, email text, city text, avatar_url text, plan text, is_public boolean,
  created_at timestamptz, last_login timestamptz, haystack text
) language sql stable security definer set search_path = public as $$
  select u.id,
    case when p.id is not null then 'creator' when c.id is not null then c.kind else 'none' end,
    coalesce(p.display_name, c.name, u.email::text), p.handle, u.email::text, coalesce(p.city, c.city), p.avatar_url,
    case when p.plan = 'premium' and (p.premium_until is null or p.premium_until > now()) then 'premium' else 'free' end,
    p.is_public, u.created_at, u.last_sign_in_at,
    fold(concat_ws(' ', p.display_name, c.name, p.handle, u.email, p.contact_email, p.city, p.region, c.city, s.names))
  from auth.users u
  left join profiles p on p.id = u.id
  left join company_members m on m.user_id = u.id
  left join companies c on c.id = m.company_id
  left join (select profile_id, string_agg(username, ' ') as names from social_accounts group by profile_id) s on s.profile_id = p.id
  where p.id is not null or c.id is not null or not exists (select 1 from staff where user_id = u.id)
$$;

-- Każde słowo zapytania musi wystąpić w danych klienta. Gdy nic nie pasuje, szuka podobnych.
create function admin_clients(
  p_query text, p_type text, p_plan text, p_state text, p_login text, p_sort text, p_desc boolean, p_page int
) returns jsonb language plpgsql stable security definer set search_path = public, extensions as $$
declare
  q text := trim(regexp_replace(fold(left(p_query, 100)), '^(https?://)?(www\.)?(kitly\.pl/)?@', ''));
  terms text[] := array(select t from unnest(regexp_split_to_array(q, '\s+')) t where t <> '' limit 6);
  similar_mode boolean := false;
  result jsonb;
  c_size constant int := 50;
begin
  if my_staff_role() is null then raise exception 'not_allowed'; end if;

  if cardinality(terms) > 0 and length(q) >= 3 then
    similar_mode := not exists (
      select 1 from client_rows() r where not exists (select 1 from unnest(terms) t where position(t in r.haystack) = 0));
  end if;

  with found as materialized (
    select r.*,
      case
        when q = '' then 0
        when similar_mode then 1 - (select avg(word_similarity(t, r.haystack)) from unnest(terms) t)
        when fold(r.name) = q or r.handle = q or lower(r.email) = q then 0
        when starts_with(fold(r.name), q) or starts_with(r.handle, q) then 1
        when position(' ' || q in ' ' || r.haystack) > 0 then 2
        else 3
      end as rank
    from client_rows() r
    where case
        when similar_mode then not exists (select 1 from unnest(terms) t where word_similarity(t, r.haystack) < 0.4)
        else not exists (select 1 from unnest(terms) t where position(t in r.haystack) = 0)
      end
      and (p_plan is null or (r.type = 'creator' and r.plan = p_plan))
      and (p_state is null or (r.type = 'creator' and r.is_public = (p_state = 'published')))
      and (p_login is null
        or (p_login = '7' and r.last_login > now() - interval '7 days')
        or (p_login = '30' and r.last_login > now() - interval '30 days')
        or (p_login = 'old' and (r.last_login is null or r.last_login <= now() - interval '30 days')))
  ),
  typed as (select * from found where p_type is null or type = p_type),
  paged as (
    select *, row_number() over (order by
      case when p_sort is null then rank end,
      case when p_sort = 'name' and not p_desc then fold(name) end,
      case when p_sort = 'name' and p_desc then fold(name) end desc,
      case when p_sort = 'login' and not p_desc then last_login end nulls last,
      case when p_sort = 'login' and p_desc then last_login end desc nulls last,
      case when p_sort = 'created' and not p_desc then created_at end,
      created_at desc, id) as pos
    from typed
    order by pos limit c_size offset c_size * (greatest(p_page, 1) - 1)
  )
  select jsonb_build_object(
    'similar', similar_mode,
    'size', c_size,
    'total', (select count(*) from typed),
    'counts', (select coalesce(jsonb_object_agg(type, n), '{}') from (select type, count(*) n from found group by type) x),
    'rows', (select coalesce(jsonb_agg(to_jsonb(paged) - 'haystack' - 'rank' - 'pos' order by pos), '[]') from paged)
  ) into result;
  return result;
end $$;

-- Karta klienta. Treści wiadomości celowo tu nie ma, jest tylko ich liczba.
create function admin_client(p_id uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare v jsonb; v_company uuid;
begin
  if my_staff_role() is null then raise exception 'not_allowed'; end if;
  select to_jsonb(r) - 'haystack' into v from client_rows() r where r.id = p_id;
  if v is null then return null; end if;
  select company_id into v_company from company_members where user_id = p_id;

  return v || jsonb_build_object(
    'profile', (select jsonb_build_object(
        'contact_email', p.contact_email, 'region', p.region, 'categories', p.categories, 'premium_until', p.premium_until,
        'has_photo', p.avatar_url is not null, 'has_bio', coalesce(p.bio, '') <> '',
        'offers', (select count(*) from offers where profile_id = p.id),
        'portfolio', (select count(*) from portfolio_items where profile_id = p.id),
        'socials', (select coalesce(jsonb_agg(jsonb_build_object('platform', platform, 'username', username, 'followers', followers) order by sort), '[]')
                    from social_accounts where profile_id = p.id),
        'views_30', (select coalesce(sum(d.views), 0) from profile_views_daily d join media_kits k on k.id = d.kit_id
                     where k.profile_id = p.id and d.day > current_date - 30),
        'messages', (select count(*) from messages where profile_id = p.id))
      from profiles p where p.id = p_id),
    'collaborations', (select coalesce(jsonb_agg(to_jsonb(x)), '[]') from (
        select id, title, company_name, creator_handle, creator_name, price_pln, status, created_at from collaborations
        where profile_id = p_id or company_id = v_company order by created_at desc limit 10) x),
    'account_views', (select coalesce(jsonb_agg(to_jsonb(x)), '[]') from (
        select id, staff_email, reason, note, created_at from account_views
        where client_id = p_id order by created_at desc limit 5) x));
end $$;

-- ========== PODGLĄD KONTA ==========
-- Tylko odczyt. Działa 30 minut po podaniu powodu, a każde wejście zostaje w dzienniku.
create function open_account_view(p_id uuid, p_reason text, p_note text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if my_staff_role() is null then raise exception 'not_allowed'; end if;
  if not exists (select 1 from profiles where id = p_id) and not exists (select 1 from company_members where user_id = p_id)
  then raise exception 'no_panel'; end if;
  -- Zwykły pracownik obsługi nie zagląda na konta zespołu kitly.
  if my_staff_role() <> 'admin' and exists (select 1 from staff where user_id = p_id) then raise exception 'not_allowed'; end if;
  insert into account_views (staff_id, staff_email, client_id, reason, note)
  select auth.uid(), u.email::text, p_id, p_reason, nullif(trim(p_note), '') from auth.users u where u.id = auth.uid();
end $$;

create function close_account_view(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  update account_views set expires_at = now() where client_id = p_id and staff_id = auth.uid() and expires_at > now();
end $$;

create function account_view(p_id uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare v_until timestamptz; v_company uuid;
begin
  if my_staff_role() is null then raise exception 'not_allowed'; end if;
  select max(expires_at) into v_until from account_views where client_id = p_id and staff_id = auth.uid() and expires_at > now();
  if v_until is null then return null; end if;
  select company_id into v_company from company_members where user_id = p_id;

  return jsonb_build_object(
    'expires_at', v_until,
    'company', (select jsonb_build_object('name', name, 'kind', kind, 'city', city) from companies where id = v_company),
    'profile', (select to_jsonb(p) - 'id' || jsonb_build_object(
        'social_accounts', (select coalesce(jsonb_agg(to_jsonb(s) - 'proof_url' order by s.sort), '[]') from social_accounts s where s.profile_id = p.id),
        'offers', (select coalesce(jsonb_agg(to_jsonb(o) order by o.sort), '[]') from offers o where o.profile_id = p.id),
        'portfolio_items', (select coalesce(jsonb_agg(to_jsonb(i) order by i.sort), '[]') from portfolio_items i where i.profile_id = p.id),
        'media_kits', (select coalesce(jsonb_agg(jsonb_build_object('id', k.id, 'is_default', k.is_default, 'template', k.template)), '[]') from media_kits k where k.profile_id = p.id))
      from profiles p where p.id = p_id),
    'views', (select coalesce(jsonb_agg(jsonb_build_object('day', d.day, 'views', d.views)), '[]')
      from profile_views_daily d join media_kits k on k.id = d.kit_id where k.profile_id = p_id and d.day > current_date - 61),
    'messages', (select coalesce(jsonb_agg(created_at), '[]') from messages where profile_id = p_id),
    'collaborations', (select coalesce(jsonb_agg(to_jsonb(c) || jsonb_build_object('collaboration_items',
        (select coalesce(jsonb_agg(to_jsonb(i) order by i.sort), '[]') from collaboration_items i where i.collaboration_id = c.id)) order by c.created_at desc), '[]')
      from collaborations c where c.profile_id = p_id or c.company_id = v_company));
end $$;

-- ========== STATYSTYKI SERWISU ==========
create function admin_stats(p_days int) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  tz constant text := 'Europe/Warsaw';
  today date := (now() at time zone tz)::date;
  d_from date := today - (p_days - 1);
  d_prev date := today - (2 * p_days - 1);
  t_from timestamptz := d_from::timestamp at time zone tz;
  t_prev timestamptz := d_prev::timestamp at time zone tz;
  unit text := case when p_days <= 31 then 'day' when p_days <= 92 then 'week' else 'month' end;
begin
  if my_staff_role() is distinct from 'admin' then raise exception 'not_allowed'; end if;
  if p_days not in (7, 30, 90, 365) then raise exception 'bad_period'; end if;

  return (
    with clients as materialized (select id, type, plan, is_public, created_at, last_login from client_rows()),
    fresh as (select * from clients where created_at >= t_from)
    select jsonb_build_object(
      'unit', unit,
      'accounts', jsonb_build_object(
        'total', (select count(*) from clients),
        'now', (select count(*) from fresh),
        'before', (select count(*) from clients where created_at >= t_prev and created_at < t_from)),
      'premium', jsonb_build_object(
        'active', (select count(*) from clients where plan = 'premium'),
        'creators', (select count(*) from clients where type = 'creator'),
        'now', (select count(*) from plan_changes where to_plan = 'premium' and created_at >= t_from),
        'before', (select count(*) from plan_changes where to_plan = 'premium' and created_at >= t_prev and created_at < t_from),
        'lost', (select count(*) from plan_changes where to_plan = 'free' and created_at >= t_from)),
      'series', (select jsonb_agg(jsonb_build_object('start', b.start, 'creator', b.creator, 'company', b.company, 'none', b.none) order by b.start) from (
        select g::date as start,
          count(f.id) filter (where f.type = 'creator') as creator,
          count(f.id) filter (where f.type in ('company', 'agency')) as company,
          count(f.id) filter (where f.type = 'none') as none
        from generate_series(date_trunc(unit, d_from::timestamp), today::timestamp, ('1 ' || unit)::interval) g
        left join fresh f on date_trunc(unit, f.created_at at time zone tz) = g
        group by g) b),
      'start', jsonb_build_object(
        'registered', (select count(*) from fresh),
        'finished', (select count(*) from fresh where type <> 'none'),
        'creators', (select count(*) from fresh where type = 'creator'),
        'published', (select count(*) from fresh where type = 'creator' and is_public),
        'contacted', (select count(*) from fresh f where type = 'creator' and (
            exists (select 1 from messages m where m.profile_id = f.id) or exists (select 1 from collaborations c where c.profile_id = f.id)))),
      'activity', jsonb_build_array(
        jsonb_build_object('key', 'visits',
          'now', (select coalesce(sum(views), 0) from profile_views_daily where day >= d_from),
          'before', (select coalesce(sum(views), 0) from profile_views_daily where day >= d_prev and day < d_from)),
        jsonb_build_object('key', 'messages',
          'now', (select count(*) from messages where created_at >= t_from),
          'before', (select count(*) from messages where created_at >= t_prev and created_at < t_from)),
        jsonb_build_object('key', 'collaborations',
          'now', (select count(*) from collaborations where created_at >= t_from),
          'before', (select count(*) from collaborations where created_at >= t_prev and created_at < t_from)),
        jsonb_build_object('key', 'value',
          'now', (select coalesce(sum(price_pln), 0) from collaborations where status in ('active', 'done') and created_at >= t_from),
          'before', (select coalesce(sum(price_pln), 0) from collaborations where status in ('active', 'done') and created_at >= t_prev and created_at < t_from)))
    ));
end $$;

-- Zastąpione przez admin_clients i admin_client.
drop function staff_accounts(text);
drop function staff_collaborations(text);

revoke execute on function fold(text), client_rows(), log_plan_change() from public, anon, authenticated;
do $$
declare f text;
begin
  foreach f in array array[
    'admin_clients(text,text,text,text,text,text,boolean,int)', 'admin_client(uuid)', 'open_account_view(uuid,text,text)',
    'close_account_view(uuid)', 'account_view(uuid)', 'admin_stats(int)'
  ] loop
    execute format('revoke execute on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end $$;
