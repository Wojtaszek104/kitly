-- Uprawnienia obsługi briefkit działają tylko po podaniu kodu z aplikacji (poziom aal2 w sesji).
-- Korzystają z tego wszystkie funkcje i polityki panelu, więc samo hasło nie wystarczy nawet przy pominięciu strony.
-- Uruchom dopiero, gdy administrator ma już włączoną weryfikację. Inaczej straci dostęp do panelu do czasu jej włączenia.
create or replace function my_staff_role() returns text
language sql stable security definer set search_path = public as $$
  select role from staff where user_id = auth.uid() and (select auth.jwt() ->> 'aal') = 'aal2'
$$;
