"use client";

import { Turnstile, type TurnstileInstance } from "@marsidev/react-turnstile";
import { useRef, useState } from "react";
import { getTheme } from "@/lib/theme";

// Klucz witryny jest publiczny. Tajny klucz zna tylko Supabase, który sprawdza odpowiedź przed logowaniem.
const SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? "0x4AAAAAAHN25tM0rinyVmVc";
const WAIT_MS = 15_000;

/**
 * Captcha Cloudflare Turnstile. Zwykle działa niewidocznie, a pole do kliknięcia pokazuje tylko podejrzanym.
 * `getToken` oddaje jednorazowy kod, więc trzeba go brać przy każdej próbie na nowo. Gdy captcha się nie wczyta
 * (np. blokada reklam), oddaje undefined, a o odmowie decyduje Supabase.
 */
export function useCaptcha(action: "login" | "signup" | "reset") {
  const widget = useRef<TurnstileInstance>(null);
  const token = useRef<string>(undefined);
  const used = useRef(false);
  const failed = useRef(false);
  const [visible, setVisible] = useState(false);
  const fail = () => void (failed.current = true);

  async function getToken() {
    // Odświeżamy dopiero przy kolejnej próbie. Reset w trakcie wysyłania mógłby unieważnić kod, który jest w drodze.
    if (used.current) {
      used.current = false;
      failed.current = false;
      widget.current?.reset();
    }
    // Interaktywnej captchy nie popędzamy: użytkownik musi zdążyć ją kliknąć.
    for (let waited = 0; !token.current && !failed.current && waited < WAIT_MS; waited += 100) {
      await new Promise((r) => setTimeout(r, 100));
    }
    const value = token.current;
    token.current = undefined;
    used.current = value !== undefined;
    return value;
  }

  const captcha = (
    <Turnstile
      ref={widget}
      siteKey={SITE_KEY}
      // Ujemny margines usuwa pustą przerwę w formularzu, gdy captcha jest niewidoczna.
      className={visible ? "" : "-mb-4"}
      style={{ minWidth: 0 }}
      options={{
        action,
        appearance: "interaction-only",
        size: "flexible",
        language: "pl",
        theme: typeof window === "undefined" ? "auto" : getTheme(),
        responseField: false,
      }}
      scriptOptions={{ onError: fail }}
      onSuccess={(value) => {
        token.current = value;
        used.current = false;
        failed.current = false;
      }}
      onExpire={() => void (token.current = undefined)}
      onError={fail}
      onUnsupported={fail}
      onBeforeInteractive={() => setVisible(true)}
      onAfterInteractive={() => setVisible(false)}
    />
  );
  return { captcha, getToken };
}
