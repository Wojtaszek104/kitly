/** Zasady i komunikaty logowania. Bez serwera i bazy, żeby dało się je testować. */

/** Wymagania dla nowego hasła. Ta sama lista jest pokazana pod polem i sprawdzana przy wysyłaniu. */
export const PASSWORD_RULES: { label: string; test: (v: string) => boolean }[] = [
  { label: "min. 8 znaków", test: (v) => v.length >= 8 },
  { label: "mała litera", test: (v) => /\p{Ll}/u.test(v) },
  { label: "duża litera", test: (v) => /\p{Lu}/u.test(v) },
  { label: "znak specjalny, np. ! ? #", test: (v) => /[^\p{L}\p{N}\s]/u.test(v) },
];

/** Pierwszy problem z nowym hasłem albo pusty tekst. */
export function newPasswordError(password: string, repeat: string) {
  const missing = PASSWORD_RULES.filter((r) => !r.test(password)).map((r) => r.label);
  if (missing.length) return `W haśle brakuje: ${missing.join("; ")}.`;
  // bcrypt w Supabase bierze pod uwagę tylko 72 bajty, a polska litera zajmuje dwa.
  if (new TextEncoder().encode(password).length > 72) return "To hasło jest za długie. Skróć je.";
  if (password !== repeat) return "Hasła nie są takie same.";
  return "";
}

const MESSAGES: Record<string, string> = {
  // Celowo nie mówimy, czy konto z tym adresem istnieje.
  invalid_credentials: "Zły e-mail lub hasło. Jeśli nie masz jeszcze hasła, ustaw je linkiem poniżej.",
  email_not_confirmed: "Najpierw potwierdź adres e-mail. Wyślij sobie link poniżej.",
  over_email_send_rate_limit: "Wysłaliśmy już kilka wiadomości. Odczekaj chwilę i spróbuj ponownie.",
  over_request_rate_limit: "Za dużo prób. Odczekaj kilka minut i spróbuj ponownie.",
  email_address_invalid: "Sprawdź, czy adres e-mail jest poprawny.",
  validation_failed: "Sprawdź, czy adres e-mail jest poprawny.",
  email_address_not_authorized:
    "Poczta briefkit nie jest jeszcze skonfigurowana, więc nie możemy wysłać wiadomości na ten adres.",
  user_already_exists: "Na ten adres jest już konto. Zaloguj się albo ustaw nowe hasło.",
  weak_password: "To hasło jest zbyt łatwe do odgadnięcia. Wymyśl inne.",
  same_password: "To Twoje obecne hasło. Wpisz inne.",
  captcha_failed:
    "Nie udało się sprawdzić, czy jesteś człowiekiem. Odśwież stronę, a jeśli to nie pomoże, wyłącz na niej blokadę reklam.",
  mfa_verification_failed: "Ten kod nie pasuje. Poczekaj na następny i przepisz go od razu.",
  mfa_challenge_expired: "Ten kod wygasł. Przepisz nowy.",
  user_banned: "To konto jest zablokowane. Napisz do nas, jeśli to pomyłka.",
};
const NEEDS_FRESH_LINK = [
  "reauthentication_needed",
  "current_password_required",
  "session_not_found",
  "session_expired",
];

export function authError(code: string | undefined, fallback = "Coś poszło nie tak. Spróbuj ponownie za chwilę.") {
  if (code && NEEDS_FRESH_LINK.includes(code)) {
    return "Dla bezpieczeństwa wyloguj się i ustaw hasło przez „Nie pamiętam hasła” na stronie logowania.";
  }
  return (code && MESSAGES[code]) || fallback;
}

/** Dokąd po podaniu kodu z aplikacji. Stała lista, żeby adres nie mógł wyprowadzić na obcą stronę. */
export function afterSecondStep(next: unknown) {
  return next === "haslo" ? "/nowe-haslo" : "/admin";
}

/**
 * Rejestracja powtórzona przed potwierdzeniem adresu: Supabase zostawia hasło z pierwszej próby, a tamtą mógł zrobić
 * ktoś obcy. Poznajemy to po mailu wysłanym później niż powstało konto. Wtedy trzeba ustawić hasło jeszcze raz.
 */
export function repeatedSignup(user: { created_at?: string; confirmation_sent_at?: string }) {
  if (!user.created_at || !user.confirmation_sent_at) return false;
  return Date.parse(user.confirmation_sent_at) - Date.parse(user.created_at) > 10_000;
}

/** Komunikat na stronie logowania po nieudanym powrocie z maila lub z Google. */
export function returnError(error: unknown) {
  if (error === "link") return "Ten link już nie działa. Wyślij sobie nowy.";
  if (error === "google") return "Logowanie przez Google nie doszło do skutku. Spróbuj ponownie.";
  return "";
}

/**
 * Dokąd po powrocie z maila lub od Google. Cele są stałe, nic nie pochodzi z adresu,
 * więc link nie wyprowadzi nikogo na obcą stronę.
 */
export function failedReturn(params: URLSearchParams) {
  const fromProvider = params.has("error") && params.get("error_code") !== "otp_expired";
  return `/login?error=${fromProvider ? "google" : "link"}`;
}
