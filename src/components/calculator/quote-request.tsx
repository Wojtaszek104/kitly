"use client";

import { useActionState } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/field";
import { keepForm } from "@/lib/keep-form";
import { requestQuote, type QuoteRequestState } from "./quote-action";

/** Ręczna wycena. Dane z kalkulatora jadą razem z formularzem i widać, co dokładnie wysyłamy. */
export function QuoteRequest({ estimate }: { estimate: string }) {
  const [state, formAction, pending] = useActionState<QuoteRequestState, FormData>(requestQuote, {});
  return (
    <section id="wycena" className="mt-20 grid scroll-mt-24 gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:gap-20">
      <div>
        <h2 className="font-display text-4xl leading-[1.02] font-extrabold tracking-[-0.03em] sm:text-5xl">
          Wycenimy to za Ciebie
        </h2>
        <p className="mt-4 text-lg text-ink-soft">
          Duże konto, nietypowe zlecenie albo oferta, która budzi wątpliwości? Opisz ją, a odpiszemy mailem z konkretną
          kwotą i uzasadnieniem.
        </p>
      </div>
      {state.sent ? (
        <Alert tone="success" className="self-start text-base">
          Mamy Twoje zgłoszenie. Odpowiedź przyjdzie na podany adres e-mail.
        </Alert>
      ) : (
        <form onSubmit={keepForm(formAction)} className="flex min-w-0 flex-col gap-5">
          <input type="hidden" name="estimate" value={estimate} />
          {/* Pułapka na boty: człowiek tego pola nie widzi. */}
          <input name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="sr-only" />
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Imię lub pseudonim">
              <Input name="name" required minLength={2} maxLength={80} autoComplete="name" />
            </Field>
            <Field label="E-mail do odpowiedzi">
              <Input name="email" type="email" required maxLength={200} autoComplete="email" />
            </Field>
          </div>
          <Field label="Link do profilu">
            <Input name="url" required maxLength={290} inputMode="url" placeholder="instagram.com/twoj.profil" />
          </Field>
          <Field label="O co prosi marka">
            <Textarea
              name="note"
              required
              minLength={10}
              maxLength={2000}
              rows={5}
              placeholder="Co promuje, ile materiałów, na kiedy i ile proponuje?"
            />
          </Field>
          <details>
            <summary className="flex min-h-11 cursor-pointer items-center text-sm font-bold text-link hover:underline">
              Dołączymy dane z kalkulatora
            </summary>
            <p className="rounded-xl bg-lilac p-4 text-sm whitespace-pre-line">{estimate}</p>
          </details>
          <Alert>{state.error}</Alert>
          <Button type="submit" disabled={pending} className="self-start">
            {pending ? "Wysyłam…" : "Poproś o wycenę"}
          </Button>
          <p className="text-sm text-dim">
            Zgłoszenie zobaczy tylko obsługa briefkit. Użyjemy go wyłącznie do odpowiedzi.
          </p>
        </form>
      )}
    </section>
  );
}
