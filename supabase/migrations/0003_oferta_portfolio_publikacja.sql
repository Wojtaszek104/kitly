-- Kroki 3-4 kreatora, publikacja profilu i poprawki bezpieczeństwa.

-- 1. Plan był chroniony tylko przy UPDATE. Bez tego przy zakładaniu profilu
--    można było wpisać sobie plan 'premium' zapytaniem z przeglądarki.
create or replace function protect_plan_columns() returns trigger language plpgsql as $$
begin
  if auth.role() in ('authenticated', 'anon') then
    if tg_op = 'INSERT' then
      new.plan = 'free';
      new.premium_until = null;
    else
      new.plan = old.plan;
      new.premium_until = old.premium_until;
    end if;
  end if;
  return new;
end $$;

drop trigger if exists profiles_protect_plan on profiles;
create trigger profiles_protect_plan before insert or update on profiles
for each row execute function protect_plan_columns();

-- 2. Linki w portfolio: tylko http(s), żeby nikt nie wstawił "javascript:".
alter table portfolio_items add constraint portfolio_url_http check (url ~* '^https?://');

-- 3. Pliki: tylko zdjęcia, maks. 5 MB (dotąd pilnowała tego tylko przeglądarka).
update storage.buckets
set file_size_limit = 5242880,
    allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif']
where id = 'media';

-- 4. Zapis całej listy naraz, w jednej transakcji. Istniejące wiersze zachowują id,
--    bo wizytówki dla firm będą się do nich odwoływać.
create or replace function save_offers(p_items jsonb) returns void
language plpgsql security invoker set search_path = public as $$
begin
  if jsonb_array_length(p_items) > 5 then raise exception 'offer_limit'; end if;

  delete from offers o where o.profile_id = auth.uid()
    and not exists (select 1 from jsonb_array_elements(p_items) i where (i->>'id')::uuid = o.id);

  insert into offers (id, profile_id, title, description, price_pln, price_type, sort)
  select (i->>'id')::uuid, auth.uid(), i->>'title', i->>'description',
         (i->>'price_pln')::int, i->>'price_type', (n - 1)::smallint
  from jsonb_array_elements(p_items) with ordinality as t(i, n)
  on conflict (id) do update set title = excluded.title, description = excluded.description,
    price_pln = excluded.price_pln, price_type = excluded.price_type, sort = excluded.sort;
end $$;

create or replace function save_portfolio(p_items jsonb) returns void
language plpgsql security invoker set search_path = public as $$
declare v_limit int;
begin
  select case when plan = 'premium' and (premium_until is null or premium_until > now()) then 50 else 6 end
    into v_limit from profiles where id = auth.uid();
  if jsonb_array_length(p_items) > coalesce(v_limit, 0) then raise exception 'portfolio_limit'; end if;

  delete from portfolio_items p where p.profile_id = auth.uid()
    and not exists (select 1 from jsonb_array_elements(p_items) i where (i->>'id')::uuid = p.id);

  insert into portfolio_items (id, profile_id, kind, url, brand_name, caption, sort)
  select (i->>'id')::uuid, auth.uid(), i->>'kind', i->>'url', i->>'brand_name', i->>'caption', (n - 1)::smallint
  from jsonb_array_elements(p_items) with ordinality as t(i, n)
  on conflict (id) do update set kind = excluded.kind, url = excluded.url,
    brand_name = excluded.brand_name, caption = excluded.caption, sort = excluded.sort;
end $$;

revoke execute on function save_offers(jsonb), save_portfolio(jsonb) from public, anon;
grant execute on function save_offers(jsonb), save_portfolio(jsonb) to authenticated;

-- 5. Licznik: tylko opublikowane profile i bez wejść samego właściciela.
create or replace function increment_view(p_kit_id uuid) returns void
language sql security definer set search_path = public as $$
  insert into profile_views_daily (kit_id, day, views)
  select k.id, current_date, 1
  from media_kits k join profiles p on p.id = k.profile_id
  where k.id = p_kit_id and p.is_public and p.id is distinct from auth.uid()
  on conflict (kit_id, day) do update set views = profile_views_daily.views + 1;
$$;
