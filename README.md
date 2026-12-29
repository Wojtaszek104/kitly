# briefkit

Media kit, cennik i współprace dla mikroinfluencerów. Next.js 16, Supabase, Tailwind 4.

## Uruchomienie

```bash
npm install
npm run dev
```

W `.env.local` potrzebne są `NEXT_PUBLIC_SUPABASE_URL` i `NEXT_PUBLIC_SUPABASE_ANON_KEY` (Supabase, Project Settings, API).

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
