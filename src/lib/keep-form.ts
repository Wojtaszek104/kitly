"use client";

import { startTransition } from "react";

/**
 * React czyści pola formularza po każdej akcji serwerowej, także gdy zwróci błąd.
 * Ręczne wywołanie akcji zostawia to, co użytkownik wpisał.
 */
export function keepForm(action: (fd: FormData) => void) {
  return (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    startTransition(() => action(fd));
  };
}
