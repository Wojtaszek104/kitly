/** W panelu administratora liczy się miejsce na dane, więc nagłówek jest mniejszy niż u klienta. */
export function AdminTitle({ hint, children }: { hint?: string; children: React.ReactNode }) {
  return (
    <div>
      <h1 className="font-display text-3xl font-extrabold tracking-tight">{children}</h1>
      {hint && <p className="mt-1 max-w-2xl text-ink-soft">{hint}</p>}
    </div>
  );
}
