-- Nowe projekty Supabase nie nadają automatycznie uprawnień do tabel rolom anon/authenticated.
-- Bez tego zapytania z aplikacji kończą się błędem 42501 "permission denied".
-- RLS z 0001_init.sql nadal decyduje, KTÓRE wiersze kto widzi i zmienia.

grant usage on schema public to anon, authenticated;

-- zalogowani użytkownicy: pełny dostęp (ograniczony przez RLS)
grant select, insert, update, delete on
  profiles, social_accounts, offers, portfolio_items,
  media_kits, kit_portfolio_items, kit_offers, feature_interest
to authenticated;

-- statystyki wejść: tylko odczyt (zapis przez funkcję increment_view)
grant select on profile_views_daily to authenticated;

-- goście: odczyt publicznych profili
grant select on
  profiles, social_accounts, offers, portfolio_items,
  media_kits, kit_portfolio_items, kit_offers
to anon;

-- kalkulator: każdy może zapisać wynik
grant insert on rate_calculations to anon, authenticated;
grant usage, select on all sequences in schema public to anon, authenticated;

-- billing tylko dla serwera (service_role)
revoke all on billing from anon, authenticated;
