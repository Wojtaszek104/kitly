import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

/**
 * Tu wraca użytkownik po kliknięciu linku z maila.
 * token_hash: nasz szablon (supabase/templates/logowanie.html), działa też w innej przeglądarce niż ta, w której wpisano e-mail.
 * code: domyślny szablon Supabase, tylko ta sama przeglądarka.
 */
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const tokenHash = searchParams.get("token_hash");
  const code = searchParams.get("code");

  if (tokenHash || code) {
    const { auth } = await createClient();
    const { error } = tokenHash
      ? await auth.verifyOtp({ type: "email", token_hash: tokenHash })
      : await auth.exchangeCodeForSession(code!);
    if (!error) return NextResponse.redirect(`${origin}/app`);
  }
  return NextResponse.redirect(`${origin}/login?error=link`);
}
