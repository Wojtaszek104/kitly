"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";

export function CopyLink({ path }: { path: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    await navigator.clipboard.writeText(window.location.origin + path);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <Button variant="dark" onClick={copy} className="min-w-40" aria-live="polite">
      {copied ? "Skopiowano" : "Kopiuj link"}
    </Button>
  );
}
