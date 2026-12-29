import "server-only";
import { NextResponse } from "next/server";
import { failedReturn } from "./auth";
import { createClient } from "./supabase/server";

/**
 * Powrót po kliknięciu linku z maila albo po logowaniu przez Google.
 * token_hash: nasz szablon (supabase/templates/logowanie.html), działa też w innej przeglądarce niż ta, w której wpisano e-mail.
 * code: Google i domyślny szablon Supabase, tylko ta sama przeglądarka.
 */
export async function finishSignIn(request: Request, next: string) {
  const { searchParams, origin } = new URL(request.url);
  const tokenHash = searchParams.get("token_hash");
  const code = searchParams.get("code");

  if (tokenHash || code) {
    const { auth } = await createClient();
    const { error } = tokenHash
      ? await auth.verifyOtp({ type: "email", token_hash: tokenHash })
      : await auth.exchangeCodeForSession(code!);
    if (!error) return NextResponse.redirect(origin + next);
    console.error("[auth]", error.code, error.message);
  }
  return NextResponse.redirect(origin + failedReturn(searchParams));
}
