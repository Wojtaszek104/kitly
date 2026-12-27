import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

// Link z naszego szablonu maila (supabase/templates/logowanie.html).
// W odróżnieniu od /auth/callback działa też w innej przeglądarce niż ta, w której wpisano e-mail.
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const tokenHash = searchParams.get("token_hash");

  if (tokenHash) {
    const supabase = await createClient();
    const { error } = await supabase.auth.verifyOtp({ type: "email", token_hash: tokenHash });
    if (!error) return NextResponse.redirect(`${origin}/app`);
  }
  return NextResponse.redirect(`${origin}/login?error=link`);
}
