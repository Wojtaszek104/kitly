/** Ekran po wysłaniu maila, wspólny dla rejestracji i zapomnianego hasła. */
export function CheckInbox({ onBack, children }: { onBack: () => void; children: React.ReactNode }) {
  return (
    <div className="part-in flex flex-col gap-4" role="status">
      <svg width="72" height="56" viewBox="0 0 72 56" aria-hidden="true">
        <rect x="2" y="6" width="60" height="44" rx="10" fill="var(--color-lilac)" />
        <path
          d="M8 16l24 18 24-18"
          fill="none"
          stroke="var(--color-violet)"
          strokeWidth="4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="60" cy="12" r="10" fill="var(--color-tag)" />
      </svg>

      <h1 className="font-display text-4xl font-extrabold tracking-tight">Sprawdź pocztę</h1>
      <p className="text-lg text-ink-soft">{children} Nie widzisz go? Zajrzyj do spamu.</p>
      <button
        type="button"
        onClick={onBack}
        className="h-11 cursor-pointer self-start font-semibold text-link hover:underline"
      >
        Zmień adres lub wyślij ponownie
      </button>
    </div>
  );
}
