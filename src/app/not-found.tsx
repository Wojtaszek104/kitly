import Link from "next/link";
export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-3 bg-mist px-5 text-center text-ink">
      <h1 className="font-(family-name:--font-display) text-4xl font-extrabold tracking-tight">Nie ma takiej strony</h1>
      <p className="text-dim">Profil nie istnieje albo twórca go ukrył.</p>
      <Link href="/" className="font-semibold text-violet">
        Przejdź na stronę główną
      </Link>
    </main>
  );
}
