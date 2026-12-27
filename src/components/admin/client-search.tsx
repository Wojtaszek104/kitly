"use client";

import { LoaderCircle, Search, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { listHref, type ListState } from "@/lib/admin";

const DELAY = 200;

/** Szuka w trakcie pisania. „/” ustawia kursor w polu, Enter otwiera pierwszy wynik. */
export function ClientSearch({ state, firstId }: { state: ListState; firstId: string | null }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [value, setValue] = useState(state.q);
  const [seen, setSeen] = useState(state.q);
  const [pending, startTransition] = useTransition();

  // Adres zmienił się bez udziału pola (Wstecz, „Wyczyść wszystko”), więc pole dogania adres.
  // Gdy zmiana pochodzi z pisania, value ma już nowszą treść i jej nie ruszamy.
  if (state.q !== seen) {
    setSeen(state.q);
    if (value.trim() === seen) setValue(state.q);
  }

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const typing = e.target instanceof HTMLElement && e.target.closest("input, textarea, select");
      if (e.key !== "/" || typing) return;
      e.preventDefault();
      input.current?.select();
    }
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      clearTimeout(timer.current);
    };
  }, []);

  function search(q: string, delay = DELAY) {
    setValue(q);
    clearTimeout(timer.current);
    timer.current = setTimeout(
      () =>
        startTransition(() =>
          router.replace(listHref(state, { q: q.trim(), sort: null, kierunek: null, klient: null, strona: 1 }), {
            scroll: false,
          }),
        ),
      delay,
    );
  }

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    // Otwieramy pierwszy wynik tylko wtedy, gdy lista na pewno dotyczy tego, co jest wpisane.
    if (!pending && firstId && value.trim() && value.trim() === state.q) {
      router.push(listHref(state, { klient: firstId }), { scroll: false });
    } else {
      search(value, 0);
    }
  }

  return (
    <form role="search" onSubmit={onSubmit} className="relative">
      <span className="pointer-events-none absolute inset-y-0 left-4 flex items-center text-dim">
        {pending ? (
          <LoaderCircle size={20} className="animate-spin" aria-label="Szukam" />
        ) : (
          <Search size={20} aria-hidden="true" />
        )}
      </span>
      <input
        ref={input}
        value={value}
        onChange={(e) => search(e.target.value)}
        aria-label="Szukaj klienta"
        placeholder="Imię, nazwa firmy, nick, e-mail lub miasto"
        autoComplete="off"
        spellCheck={false}
        maxLength={100}
        className="h-13 w-full rounded-xl border border-line bg-mist pr-14 pl-12 text-lg font-medium transition-[background-color,border-color,box-shadow] duration-200 placeholder:text-dim hover:border-edge focus:border-violet focus:bg-surface focus:shadow-[0_0_0_4px_var(--color-lilac)] focus:outline-none"
      />
      <span className="absolute inset-y-0 right-2 flex items-center">
        {value ? (
          <button
            type="button"
            onClick={() => {
              search("", 0);
              input.current?.focus();
            }}
            aria-label="Wyczyść wyszukiwanie"
            className="flex size-10 cursor-pointer items-center justify-center rounded-lg text-dim hover:bg-lilac hover:text-ink"
          >
            <X size={18} aria-hidden="true" />
          </button>
        ) : (
          <kbd className="mr-2 hidden rounded-md border border-line bg-surface px-2 py-0.5 text-sm font-semibold text-dim lg:block">
            /
          </kbd>
        )}
      </span>
    </form>
  );
}
