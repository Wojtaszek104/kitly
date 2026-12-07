import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { io } from "next/cache";

export async function createClient() {
  const cookieStore = await cookies();
  // Supabase sprawdza ważność sesji przez Date.now(). Przy cacheComponents Next.js 16
  // trzeba zaznaczyć, że to dzieje się przy każdym żądaniu, a nie podczas prerenderingu.
  await io();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          } catch {
            // Wywołane z Server Component – sesję odświeża proxy.ts, więc można zignorować.
          }
        },
      },
    }
  );
}
