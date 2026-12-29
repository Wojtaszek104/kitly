-- Konfigurator szablonu (Premium): własny układ profilu, nadawanie planu przez administratora, lista chętnych.

-- ========== WŁASNY UKŁAD ==========
alter table media_kits add column layout jsonb;
alter table media_kits add constraint media_kits_layout_size check (layout is null or length(layout::text) <= 100000);
alter table media_kits drop constraint media_kits_template_check;
alter table media_kits add constraint media_kits_template_check check (template in ('minimal', 'karta', 'kolumna', 'wlasny'));
alter table media_kits add constraint media_kits_custom_needs_layout check (template <> 'wlasny' or layout is not null);

create function is_premium(p_id uuid) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = p_id and plan = 'premium' and (premium_until is null or premium_until > now()))
$$;

-- Zapis własnego układu i użycie go na profilu wymaga Premium, także przy zapytaniach z pominięciem aplikacji.
-- Po wygaśnięciu planu układ zostaje w bazie, a profil wraca do szablonu Karta (decyduje o tym aplikacja).
create function protect_custom_layout() returns trigger language plpgsql set search_path = public as $$
begin
  if auth.role() in ('authenticated', 'anon') and not is_premium(new.profile_id) then
    if tg_op = 'INSERT' then
      if new.layout is not null or new.template = 'wlasny' then raise exception 'premium_required'; end if;
    elsif (new.layout is distinct from old.layout and new.layout is not null)
       or (new.template = 'wlasny' and old.template <> 'wlasny') then
      raise exception 'premium_required';
    end if;
  end if;
  return new;
end $$;
create trigger media_kits_protect_layout before insert or update on media_kits
for each row execute function protect_custom_layout();

-- ========== NADAWANIE PLANU ==========
-- Dotąd nikt zalogowany nie mógł zmienić planu. Teraz może to administrator, a zmiana trafia do plan_changes.
create or replace function protect_plan_columns() returns trigger language plpgsql set search_path = public as $$
begin
  if auth.role() in ('authenticated', 'anon') and my_staff_role() is distinct from 'admin' then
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

-- p_days: na ile dni nadać Premium, null = odebrać.
create function set_client_plan(p_id uuid, p_days int) returns void
language plpgsql security definer set search_path = public as $$
begin
  if my_staff_role() is distinct from 'admin' then raise exception 'not_allowed'; end if;
  if p_days not between 1 and 3660 then raise exception 'bad_period'; end if;
  update profiles set
    plan = case when p_days is null then 'free'::plan else 'premium'::plan end,
    premium_until = now() + make_interval(days => p_days)
  where id = p_id;
  if not found then raise exception 'not_found'; end if;
end $$;

-- ========== CHĘTNI NA PREMIUM ==========
delete from feature_interest a using feature_interest b
where a.profile_id = b.profile_id and a.feature = b.feature and a.id > b.id;
create unique index feature_interest_once on feature_interest (profile_id, feature);
alter table feature_interest add constraint feature_interest_known check (feature in ('configurator', 'kit_versions'));

create function admin_interest() returns int language plpgsql stable security definer set search_path = public as $$
begin
  if my_staff_role() is distinct from 'admin' then raise exception 'not_allowed'; end if;
  return (select count(distinct profile_id) from feature_interest);
end $$;

-- ========== PODGLĄD KONTA: także własny układ ==========
create or replace function account_view(p_id uuid) returns jsonb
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
        'media_kits', (select coalesce(jsonb_agg(jsonb_build_object('id', k.id, 'is_default', k.is_default, 'template', k.template, 'layout', k.layout)), '[]') from media_kits k where k.profile_id = p.id))
      from profiles p where p.id = p_id),
    'views', (select coalesce(jsonb_agg(jsonb_build_object('day', d.day, 'views', d.views)), '[]')
      from profile_views_daily d join media_kits k on k.id = d.kit_id where k.profile_id = p_id and d.day > current_date - 61),
    'messages', (select coalesce(jsonb_agg(created_at), '[]') from messages where profile_id = p_id),
    'collaborations', (select coalesce(jsonb_agg(to_jsonb(c) || jsonb_build_object('collaboration_items',
        (select coalesce(jsonb_agg(to_jsonb(i) order by i.sort), '[]') from collaboration_items i where i.collaboration_id = c.id)) order by c.created_at desc), '[]')
      from collaborations c where c.profile_id = p_id or c.company_id = v_company));
end $$;

revoke execute on function protect_custom_layout(), protect_plan_columns() from public, anon, authenticated;
revoke execute on function is_premium(uuid), set_client_plan(uuid, int), admin_interest() from public, anon;
grant execute on function is_premium(uuid), set_client_plan(uuid, int), admin_interest() to authenticated;
