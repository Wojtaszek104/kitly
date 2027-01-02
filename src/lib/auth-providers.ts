import "server-only";
import { cacheLife } from "next/cache";

/** Przycisk Google pojawia się sam, gdy zostanie włączony w Supabase. Bez tego prowadziłby do strony z błędem. */
export async function googleEnabled(): Promise<boolean> {
  "use cache";
  cacheLife("minutes");
  try {
    const res = await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/auth/v1/settings`, {
      headers: { apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY! },
      signal: AbortSignal.timeout(3000),
    });
    return res.ok && (await res.json())?.external?.google === true;
  } catch {
    return false;
  }
}
