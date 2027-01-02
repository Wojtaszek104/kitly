-- Ochrona przed zapychaniem bazy i miejsca na zdjęcia przez kogoś, kto omija stronę i woła API bezpośrednio.

-- 1. Gość niczego nie zapisuje wprost do tabel. Ma do tego trzy funkcje z limitami: wiadomość, wycena, wejście na profil.
revoke insert, update, delete, truncate, references, trigger on all tables in schema public from anon;
revoke truncate, references, trigger on all tables in schema public from authenticated;
alter default privileges in schema public revoke insert, update, delete, truncate, references, trigger on tables from anon;
alter default privileges in schema public revoke truncate, references, trigger on tables from authenticated;

-- Nieużywana, a każdy mógł do niej dopisywać bez ograniczeń.
drop policy if exists "anyone logs calc" on rate_calculations;
revoke all on rate_calculations from anon, authenticated;

-- 2. Długości pól. Te same lub luźniejsze niż w formularzach (src/lib/validation.ts).
alter table profiles
  add constraint profiles_display_name_len check (char_length(display_name) <= 60),
  add constraint profiles_bio_len check (char_length(bio) <= 300),
  add constraint profiles_avatar_http check (avatar_url is null or avatar_url = '' or (avatar_url ~* '^https?://' and char_length(avatar_url) <= 500)),
  add constraint profiles_place_len check (char_length(city) <= 60 and char_length(region) <= 60),
  add constraint profiles_categories_size check (char_length(categories::text) <= 500),
  add constraint profiles_contact_email_len check (char_length(contact_email) <= 200);
alter table offers
  add constraint offers_title_len check (char_length(title) <= 80),
  add constraint offers_description_len check (char_length(description) <= 200);
alter table portfolio_items
  add constraint portfolio_url_len check (char_length(url) <= 500),
  add constraint portfolio_text_len check (char_length(brand_name) <= 60 and char_length(caption) <= 300);
alter table social_accounts
  add constraint social_text_len check (
    char_length(username) <= 60 and char_length(audience_age) <= 20
    and char_length(audience_top_city) <= 60 and char_length(proof_url) <= 500);
alter table media_kits
  add constraint media_kits_text_len check (char_length(name) <= 100 and char_length(slug) <= 100),
  add constraint media_kits_theme_size check (length(theme::text) <= 10000);

-- 3. Ile wierszy może mieć jedno konto. Po wstawieniu, bo zapis listy najpierw aktualizuje to, co już jest.
create function enforce_row_limit() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_count int; v_limit int := tg_argv[0]::int;
begin
  if tg_nargs > 1 and is_premium(new.profile_id) then v_limit := tg_argv[1]::int; end if;
  execute format('select count(*) from %I.%I where profile_id = $1', tg_table_schema, tg_table_name)
    into v_count using new.profile_id;
  if v_count > v_limit then raise exception '%', tg_argv[2]; end if;
  return null;
end $$;
revoke execute on function enforce_row_limit() from public, anon, authenticated;

create trigger offers_limit after insert on offers for each row execute function enforce_row_limit(5, 5, 'offer_limit');
create trigger portfolio_limit after insert on portfolio_items for each row execute function enforce_row_limit(6, 50, 'portfolio_limit');
create trigger social_limit after insert on social_accounts for each row execute function enforce_row_limit(10, 10, 'social_limit');
create trigger kits_limit after insert on media_kits for each row execute function enforce_row_limit(10, 10, 'kit_limit');
create trigger interest_limit after insert on feature_interest for each row execute function enforce_row_limit(10, 10, 'interest_limit');

-- 4. Miejsce na zdjęcia: 100 MB na konto, 400 MB w Premium.
create function can_upload_media() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(sum((o.metadata->>'size')::bigint), 0)
         < case when is_premium(auth.uid()) then 400 else 100 end * 1024 * 1024
     and count(*) < 500
  from storage.objects o
  where o.bucket_id = 'media' and (storage.foldername(o.name))[1] = auth.uid()::text;
$$;
revoke execute on function can_upload_media() from public, anon;
grant execute on function can_upload_media() to authenticated;

drop policy if exists "upload own media" on storage.objects;
create policy "upload own media" on storage.objects for insert to authenticated with check (
  bucket_id = 'media' and (storage.foldername(name))[1] = auth.uid()::text and can_upload_media()
);
