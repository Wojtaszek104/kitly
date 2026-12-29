-- Prośby o ręczną wycenę ze strony /kalkulator. Wysyła je każdy, czyta tylko obsługa kitly.
create table quote_requests (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 80),
  email text not null check (char_length(email) <= 200 and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  -- Adres trafia do linku w panelu, więc baza sama pilnuje protokołu.
  profile_url text not null check (char_length(profile_url) <= 300 and profile_url ~* '^https?://'),
  note text not null check (char_length(note) between 10 and 2000),
  estimate text not null default '' check (char_length(estimate) <= 1500),
  answered_at timestamptz,
  created_at timestamptz not null default now()
);
create index quote_requests_inbox on quote_requests (created_at desc);

alter table quote_requests enable row level security;
create policy "staff read" on quote_requests for select using ((select my_staff_role()) is not null);
create policy "staff mark" on quote_requests for update
  using ((select my_staff_role()) is not null) with check ((select my_staff_role()) is not null);
create policy "staff delete" on quote_requests for delete using ((select my_staff_role()) is not null);

-- Obsługa czyta, oznacza i usuwa. Treści zgłoszenia nikt nie zmieni.
revoke all on quote_requests from anon, authenticated;
grant select, delete on quote_requests to authenticated;
grant update (answered_at) on quote_requests to authenticated;

-- Jedyna droga do wysłania prośby. Limit chroni przed spamem: 3 dziennie z jednego adresu, 200 łącznie.
create function request_quote(p_name text, p_email text, p_url text, p_note text, p_estimate text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from quote_requests where lower(email) = lower(trim(p_email))
        and created_at > now() - interval '1 day') >= 3
     or (select count(*) from quote_requests where created_at > now() - interval '1 day') >= 200
  then raise exception 'rate_limit'; end if;

  insert into quote_requests (name, email, profile_url, note, estimate)
  values (trim(p_name), trim(p_email), trim(p_url), trim(p_note), coalesce(p_estimate, ''));
end $$;
revoke execute on function request_quote(text, text, text, text, text) from public;
grant execute on function request_quote(text, text, text, text, text) to anon, authenticated;
