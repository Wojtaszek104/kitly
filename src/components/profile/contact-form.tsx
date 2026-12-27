"use client";

import { useActionState } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { keepForm } from "@/lib/keep-form";
import { sendMessage, type ContactState } from "./contact-action";

type Props = {
  handle: string;
  name: string;
  email: string | null;
  offers: { id: string; title: string }[];
  disabled: boolean;
};

export function ContactForm({ handle, name, email, offers, disabled }: Props) {
  const [state, formAction, pending] = useActionState<ContactState, FormData>(sendMessage, {});

  return (
    <section id="kontakt" className="flex scroll-mt-6 flex-col gap-5 rounded-3xl bg-lilac p-5 @xl:p-8">
      <h2 className="font-display text-3xl font-extrabold tracking-tight">Napisz do mnie</h2>
      {state.sent ? (
        <Alert tone="success" className="text-base">
          Wiadomość wysłana. Odpowiedź przyjdzie na podany adres e-mail.
        </Alert>
      ) : (
        <form onSubmit={keepForm(formAction)} className="flex flex-col gap-4">
          <input type="hidden" name="handle" value={handle} />
          {/* Pułapka na boty: człowiek tego pola nie widzi. */}
          <input name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="sr-only" />
          <div className="grid gap-4 @xl:grid-cols-2">
            <Field label="Imię lub firma">
              <Input
                name="name"
                required
                minLength={2}
                maxLength={80}
                autoComplete="organization"
                placeholder="np. Piekarnia pod Lipą"
              />
            </Field>
            <Field label="E-mail do odpowiedzi">
              <Input
                name="email"
                type="email"
                required
                maxLength={200}
                autoComplete="email"
                placeholder="kontakt@firma.pl"
              />
            </Field>
          </div>
          {offers.length > 0 && (
            <Field label="Czego dotyczy">
              <Select name="offer" defaultValue="">
                <option value="">Innej współpracy</option>
                {offers.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.title}
                  </option>
                ))}
              </Select>
            </Field>
          )}
          <Field label="Wiadomość">
            <Textarea
              name="body"
              required
              minLength={10}
              maxLength={2000}
              rows={5}
              placeholder="Co promujecie i na kiedy?"
            />
          </Field>
          <Alert>{state.error}</Alert>
          <Button type="submit" disabled={pending || disabled} className="self-start">
            {pending ? "Wysyłam…" : "Wyślij wiadomość"}
          </Button>
          <p className="text-sm text-ink-soft">
            {disabled
              ? "Formularz zadziała po opublikowaniu profilu."
              : `${name} zobaczy Twoje imię, e-mail i treść wiadomości.`}
            {!disabled && email && (
              <>
                {" "}
                Wolisz zwykłego maila?{" "}
                <a href={`mailto:${email}`} className="font-bold text-violet-deep underline">
                  {email}
                </a>
              </>
            )}
          </p>
        </form>
      )}
    </section>
  );
}
