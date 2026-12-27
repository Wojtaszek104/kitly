"use client";

import { useState } from "react";

export function CopyLink({ path }: { path: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    await navigator.clipboard.writeText(window.location.origin + path);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <button
      type="button"
      onClick={copy}
      className="h-12 flex-1 rounded-xl bg-ink px-4 font-semibold text-white transition-[background-color,transform] duration-200 hover:bg-violet-deep active:scale-[0.98]"
      aria-live="polite"
    >
      {copied ? "Skopiowano" : "Kopiuj link"}
    </button>
  );
}
