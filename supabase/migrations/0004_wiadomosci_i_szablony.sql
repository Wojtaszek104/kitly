-- Wiadomości od marek, wybór szablonu profilu i poprawki ze skanera Supabase.

-- 1. Wiadomości z formularza na publicznym profilu.
create table messages (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references profiles on delete cascade,
  sender_name text not null check (char_length(sender_name) between 2 and 80),
  sender_email text not null check (char_length(sender_email) <= 200 and sender_email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  offer_title text,
  body text not null check (char_length(body) between 10 and 2000),
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index messages_inbox on messages (profile_id, created_at desc);

alter table messages enable row level security;
create policy "own messages read" on messages for select using (profile_id = auth.uid());
create policy "own messages mark" on messages for update using (profile_id = auth.uid()) with check (profile_id = auth.uid());
create policy "own messages delete" on messages for delete using (profile_id = auth.uid());

-- Twórca może tylko czytać, oznaczać i usuwać. Treści nikt nie zmieni.
revoke all on messages from anon, authenticated;
grant select, delete on messages to authenticated;
grant update (read_at) on messages to authenticated;

-- Jedyna droga do wysłania wiadomości: sprawdza, czy profil jest publiczny, i ogranicza spam.
create or replace function send_message(p_handle text, p_name text, p_email text, p_offer_id uuid, p_body text)
returns void language plpgsql security definer set search_path = public as $$
declare v_profile uuid;
begin
  select id into v_profile from profiles where handle = p_handle and is_public;
  if v_profile is null then raise exception 'profile_not_found'; end if;

  if (select count(*) from messages where profile_id = v_profile and lower(sender_email) = lower(trim(p_email))
        and created_at > now() - interval '1 day') >= 3
     or (select count(*) from messages where profile_id = v_profile
        and created_at > now() - interval '1 day') >= 50
  then raise exception 'rate_limit'; end if;

  insert into messages (profile_id, sender_name, sender_email, offer_title, body)
  values (v_profile, trim(p_name), trim(p_email),
          (select title from offers where id = p_offer_id and profile_id = v_profile), trim(p_body));
end $$;
revoke execute on function send_message(text, text, text, uuid, text) from public;
grant execute on function send_message(text, text, text, uuid, text) to anon, authenticated;

-- 2. Domyślny szablon to „karta”, czyli dotychczasowy wygląd profilu.
alter table media_kits alter column template set default 'karta';
update media_kits set template = 'karta' where template = 'minimal';

-- 3. Ostrzeżenia skanera: stały search_path i funkcje wyzwalaczy niedostępne z API.
alter function set_updated_at() set search_path = public;
alter function protect_plan_columns() set search_path = public;
revoke execute on function set_updated_at(), protect_plan_columns(), create_default_kit() from public, anon, authenticated;
