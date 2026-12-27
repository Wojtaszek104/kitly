"use client";

import { useState } from "react";

/** Kliknięcie w wartość kopiuje ją do schowka. */
export function CopyText({ text, label = text }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      title="Kopiuj"
      onClick={async () => {
        await navigator.clipboard.writeText(text);
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
      }}
      className="max-w-full cursor-copy text-right font-semibold break-all hover:text-violet"
    >
      <span aria-live="polite">{copied ? "Skopiowano" : label}</span>
    </button>
  );
}
