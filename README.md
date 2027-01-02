# briefkit

Media kit, cennik i współprace dla mikroinfluencerów. Next.js 16, Supabase, Tailwind 4.

## Uruchomienie

```bash
npm install
npm run dev
```

W `.env.local` potrzebne są `NEXT_PUBLIC_SUPABASE_URL` i `NEXT_PUBLIC_SUPABASE_ANON_KEY` (Supabase, Project Settings, API).

## Gałęzie i serwer

- Nowe rzeczy powstają na `feat/...`, a PR idzie do `dev`. Tam sprawdzamy je na stronie testowej.
- Gdy wszystko działa, robimy PR z `dev` do `main`. Merge do `main` wgrywa stronę dla użytkowników.
- Gałęzi `dev` nie usuwamy.

| | Produkcja | Test | Komputer |
|---|---|---|---|
| Gałąź | `main` | `dev` | dowolna |
| Adres | briefkit.pl | dev.briefkit.pl | localhost:3000 |
| Baza Supabase | produkcyjna | testowa | testowa |

Zmienne na serwerze: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` (osobne dla produkcji i testów) oraz `INDEXING=on`, tylko na produkcji i dopiero po starcie. Bez niej strona nie pokaże się w Google.

Migrację uruchamiamy najpierw w bazie testowej, a w produkcyjnej tuż przed merge do `main`.

## Testy

```bash
npm test             # wszystkie testy raz
npm run test:watch   # przy pracy: powtarza testy po każdym zapisie
npm run check        # linter, typy i testy, czyli to samo co na GitHubie przed buildem
```

- `src/lib/*.test.ts`: logika i walidacja formularzy.
- `tests/db/*.test.ts`: baza. Prawdziwy Postgres w pamięci (PGlite) ze wszystkimi migracjami z `supabase/migrations`, bez Dockera i bez łączenia się z Supabase. Sprawdza, kto co może odczytać i zmienić.

Nowa funkcja w bazie dostępna bez logowania musi trafić na listę w `tests/db/security.test.ts`, inaczej test nie przejdzie. To celowe.

## Gdzie co jest

- `src/app`: strony. `/app` to panel klienta, `/admin` panel administratora, `/@nick` profil publiczny.
- `src/components/ui`: wspólne klocki (przyciski, pola, karty).
- `src/lib`: logika bez interfejsu.
- `src/styles`: kolory, czcionka i ruch.
- `supabase/migrations`: zmiany w bazie, po kolei.

## Logowanie

E-mail i hasło albo Google. Nowy adres trzeba potwierdzić linkiem z maila. Gdy rejestrację powtórzono przed potwierdzeniem, po kliknięciu trzeba jeszcze raz wpisać hasło, bo Supabase zostawia to z pierwszej próby. Oba maile używają szablonu `supabase/templates/logowanie.html`.

Logowanie, rejestracja i reset hasła mają captchę Cloudflare Turnstile. Klucz witryny jest w `src/components/auth/use-captcha.tsx`, a tajny tylko w Supabase (Authentication, Attack Protection). Captcha działa na domenach wpisanych w Cloudflare: briefkit.pl, dev i localhost.

Panel `/admin` wymaga dodatkowo kodu z aplikacji (`/weryfikacja`). Pilnuje tego też baza: `my_staff_role()` zwraca rolę tylko w sesji aal2. Gdy ktoś z obsługi zgubi telefon i klucz, usuń jego wpis z `auth.mfa_factors` w Supabase i przy następnym wejściu ustawi kod od nowa.

Przycisk Google pokazuje się sam po włączeniu Google w Supabase (Authentication, Sign In / Providers). Może to potrwać kilka minut.
