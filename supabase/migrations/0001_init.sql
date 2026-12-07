-- kitly: schemat startowy (MVP)
-- Uruchom w Supabase: SQL Editor -> wklej -> Run
-- albo: supabase db push (jeśli używasz Supabase CLI)

-- ========== TYPY ==========
create type platform as enum ('instagram', 'tiktok', 'youtube', 'facebook');
create type plan as enum ('free', 'premium');

-- ========== PROFILE ==========
create table profiles (
  id uuid primary key references auth.users on delete cascade,
  handle text unique not null check (handle ~ '^[a-z0-9_.]{3,30}$'),
  display_name text not null,
  bio text,
  avatar_url text,
  city text,
  region text,                          -- województwo
  categories text[] not null default '{}',
  contact_email text,
  is_public boolean not null default false,
  plan plan not null default 'free',
  premium_until timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table social_accounts (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references profiles on delete cascade,
  platform platform not null,
  username text not null,
  followers int check (followers >= 0),
  avg_views int check (avg_views >= 0),
  engagement_rate numeric(5,2),
  audience_female_pct smallint check (audience_female_pct between 0 and 100),
  audience_age text,                    -- np. '25-34'
  audience_top_city text,
  stats_as_of date,
  proof_url text,                       -- opcjonalny zrzut ekranu (Storage)
  sort smallint not null default 0
);

create table offers (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references profiles on delete cascade,
  title text not null,
  description text,
  price_pln int check (price_pln >= 0),
  price_type text not null default 'from' check (price_type in ('fixed', 'from', 'barter')),
  sort smallint not null default 0
);

create table portfolio_items (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references profiles on delete cascade,
  kind text not null check (kind in ('image', 'link')),
  url text not null,
  brand_name text,
  caption text,
  sort smallint not null default 0
);

-- ========== WERSJE MEDIA KITU ==========
-- Free: 1 kit (is_default). Premium: do 5 – limit pilnujemy w aplikacji.
create table media_kits (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references profiles on delete cascade,
  name text not null default 'Mój media kit',
  slug text,                            -- null = domyślny pod /@handle, inaczej /@handle/slug
  template text not null default 'minimal' check (template in ('minimal', 'karta', 'kolumna')),
  theme jsonb not null default '{}',
  is_default boolean not null default false,
  created_at timestamptz not null default now(),
  unique (profile_id, slug)
);
create unique index one_default_kit on media_kits (profile_id) where is_default;

create table kit_portfolio_items (
  kit_id uuid references media_kits on delete cascade,
  item_id uuid references portfolio_items on delete cascade,
  sort smallint not null default 0,
  primary key (kit_id, item_id)
);

create table kit_offers (
  kit_id uuid references media_kits on delete cascade,
  offer_id uuid references offers on delete cascade,
  sort smallint not null default 0,
  primary key (kit_id, offer_id)
);

-- ========== STATYSTYKI I KALKULATOR ==========
create table profile_views_daily (
  kit_id uuid references media_kits on delete cascade,
  day date not null,
  views int not null default 0,
  primary key (kit_id, day)
);

create table rate_calculations (
  id bigint generated always as identity primary key,
  platform platform,
  followers int,
  avg_views int,
  format text,
  result_low int,
  result_high int,
  created_at timestamptz not null default now()
);

-- kliknięcia w zablokowane funkcje premium ("fałszywe drzwi")
create table feature_interest (
  id bigint generated always as identity primary key,
  profile_id uuid references profiles on delete cascade,
  feature text not null,                -- np. 'configurator', 'kit_versions'
  created_at timestamptz not null default now()
);

-- tylko serwer (service role) – brak polityk = brak dostępu z przeglądarki
create table billing (
  profile_id uuid primary key references profiles on delete cascade,
  stripe_customer_id text unique,
  stripe_subscription_id text,
  status text,
  current_period_end timestamptz
);

-- ========== TRIGGERY ==========
create or replace function set_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;

create trigger profiles_updated_at before update on profiles
for each row execute function set_updated_at();

-- nowy profil -> automatycznie domyślny kit
create or replace function create_default_kit() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into media_kits (profile_id, is_default) values (new.id, true);
  return new;
end $$;

create trigger profiles_default_kit after insert on profiles
for each row execute function create_default_kit();

-- licznik wejść: wywoływany z publicznej strony profilu
create or replace function increment_view(p_kit_id uuid) returns void
language sql security definer set search_path = public as $$
  insert into profile_views_daily (kit_id, day, views)
  values (p_kit_id, current_date, 1)
  on conflict (kit_id, day) do update set views = profile_views_daily.views + 1;
$$;
grant execute on function increment_view(uuid) to anon, authenticated;

-- ========== RLS ==========
alter table profiles enable row level security;
alter table social_accounts enable row level security;
alter table offers enable row level security;
alter table portfolio_items enable row level security;
alter table media_kits enable row level security;
alter table kit_portfolio_items enable row level security;
alter table kit_offers enable row level security;
alter table profile_views_daily enable row level security;
alter table rate_calculations enable row level security;
alter table feature_interest enable row level security;
alter table billing enable row level security;

-- profiles: publiczne do odczytu, edycja tylko właściciel
-- UWAGA: kolumn plan/premium_until nie zmieniamy z przeglądarki (patrz trigger niżej)
create policy "public profiles readable" on profiles for select using (is_public or auth.uid() = id);
create policy "own profile insert" on profiles for insert with check (auth.uid() = id);
create policy "own profile update" on profiles for update using (auth.uid() = id);

create or replace function protect_plan_columns() returns trigger language plpgsql as $$
begin
  if auth.role() = 'authenticated' then
    new.plan = old.plan;
    new.premium_until = old.premium_until;
  end if;
  return new;
end $$;
create trigger profiles_protect_plan before update on profiles
for each row execute function protect_plan_columns();

-- dane podrzędne: odczyt gdy profil publiczny, zapis tylko właściciel
create policy "read social" on social_accounts for select using (
  exists (select 1 from profiles p where p.id = profile_id and (p.is_public or p.id = auth.uid())));
create policy "write social" on social_accounts for all using (profile_id = auth.uid()) with check (profile_id = auth.uid());

create policy "read offers" on offers for select using (
  exists (select 1 from profiles p where p.id = profile_id and (p.is_public or p.id = auth.uid())));
create policy "write offers" on offers for all using (profile_id = auth.uid()) with check (profile_id = auth.uid());

create policy "read portfolio" on portfolio_items for select using (
  exists (select 1 from profiles p where p.id = profile_id and (p.is_public or p.id = auth.uid())));
create policy "write portfolio" on portfolio_items for all using (profile_id = auth.uid()) with check (profile_id = auth.uid());

create policy "read kits" on media_kits for select using (
  exists (select 1 from profiles p where p.id = profile_id and (p.is_public or p.id = auth.uid())));
create policy "write kits" on media_kits for all using (profile_id = auth.uid()) with check (profile_id = auth.uid());

create policy "read kit items" on kit_portfolio_items for select using (
  exists (select 1 from media_kits k join profiles p on p.id = k.profile_id
          where k.id = kit_id and (p.is_public or p.id = auth.uid())));
create policy "write kit items" on kit_portfolio_items for all using (
  exists (select 1 from media_kits k where k.id = kit_id and k.profile_id = auth.uid()))
  with check (exists (select 1 from media_kits k where k.id = kit_id and k.profile_id = auth.uid()));

create policy "read kit offers" on kit_offers for select using (
  exists (select 1 from media_kits k join profiles p on p.id = k.profile_id
          where k.id = kit_id and (p.is_public or p.id = auth.uid())));
create policy "write kit offers" on kit_offers for all using (
  exists (select 1 from media_kits k where k.id = kit_id and k.profile_id = auth.uid()))
  with check (exists (select 1 from media_kits k where k.id = kit_id and k.profile_id = auth.uid()));

-- statystyki widzi tylko właściciel (zapis idzie przez increment_view)
create policy "own views" on profile_views_daily for select using (
  exists (select 1 from media_kits k where k.id = kit_id and k.profile_id = auth.uid()));

-- kalkulator: każdy może dopisać wynik, nikt nie czyta z przeglądarki
create policy "anyone logs calc" on rate_calculations for insert with check (true);

create policy "own interest" on feature_interest for insert with check (profile_id = auth.uid());

-- ========== STORAGE ==========
-- Bucket 'media' (publiczny odczyt), pliki w folderze = id użytkownika: media/<uid>/...
insert into storage.buckets (id, name, public) values ('media', 'media', true)
on conflict (id) do nothing;

create policy "upload own media" on storage.objects for insert to authenticated
with check (bucket_id = 'media' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "update own media" on storage.objects for update to authenticated
using (bucket_id = 'media' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "delete own media" on storage.objects for delete to authenticated
using (bucket_id = 'media' and (storage.foldername(name))[1] = auth.uid()::text);
