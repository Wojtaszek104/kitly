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
      className="h-12 flex-1 rounded-xl bg-[#15151A] font-semibold text-white"
      aria-live="polite"
    >
      {copied ? "Skopiowano" : "Kopiuj link"}
    </button>
  );
}
