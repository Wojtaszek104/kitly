import "server-only";
import { NextResponse } from "next/server";
import { failedReturn, repeatedSignup } from "./auth";
import { createClient } from "./supabase/server";

/**
 * Powrót po kliknięciu linku z maila albo po logowaniu przez Google.
 * token_hash: nasz szablon (supabase/templates/logowanie.html), działa też w innej przeglądarce niż ta, w której wpisano e-mail.
 * code: Google i domyślny szablon Supabase, tylko ta sama przeglądarka.
 */
export async function finishSignIn(request: Request, next: string, { signup = false } = {}) {
  const { searchParams, origin } = new URL(request.url);
  const tokenHash = searchParams.get("token_hash");
  const code = searchParams.get("code");

  if (tokenHash || code) {
    const { auth } = await createClient();
    const { data, error } = tokenHash
      ? await auth.verifyOtp({ type: "email", token_hash: tokenHash })
      : await auth.exchangeCodeForSession(code!);
    if (!error) {
      const { user } = data;
      // Tylko tuż po potwierdzeniu adresu. Zwykłe logowanie przez Google też tędy wraca.
      const justConfirmed = Date.now() - Date.parse(user?.email_confirmed_at ?? "") < 60_000;
      const setPassword = signup && user && justConfirmed && repeatedSignup(user);
      return NextResponse.redirect(origin + (setPassword ? "/nowe-haslo?potwierdz=1" : next));
    }
    console.error("[auth]", error.code, error.message);
  }
  return NextResponse.redirect(origin + failedReturn(searchParams));
}
