"use client";

import { ArrowLeft } from "lucide-react";
import { useState, useTransition } from "react";
import { deleteMessage, markMessageRead } from "@/app/app/actions";
import { Badge } from "@/components/ui/badge";
import { Button, ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { CardTitle } from "@/components/ui/heading";
import { cx } from "@/lib/cx";
import { CopyLink } from "./copy-link";

export type Message = {
  id: string;
  sender_name: string;
  sender_email: string;
  offer_title: string | null;
  body: string;
  read_at: string | null;
  created_at: string;
};

const when = (iso: string, long = false) =>
  new Date(iso).toLocaleString("pl-PL", {
    timeZone: "Europe/Warsaw",
    day: "numeric",
    month: long ? "long" : "short",
    ...(long && { year: "numeric", hour: "2-digit", minute: "2-digit" }),
  });

/** Lista i treść obok siebie, a na telefonie jedno zamiast drugiego. */
export function Inbox({ messages, path, isPublic }: { messages: Message[]; path: string; isPublic: boolean }) {
  const [openId, setOpenId] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const open = messages.find((m) => m.id === openId);

  function show(m: Message) {
    setOpenId(m.id);
    if (!m.read_at) startTransition(() => markMessageRead(m.id));
  }

  function remove(m: Message) {
    if (!window.confirm(`Usunąć wiadomość od: ${m.sender_name}? Nie da się tego cofnąć.`)) return;
    startTransition(async () => {
      await deleteMessage(m.id);
      setOpenId(null);
    });
  }

  if (messages.length === 0) {
    return (
      <Card className="items-start">
        <CardTitle>Tu trafią zapytania od marek</CardTitle>
        <p className="max-w-xl text-ink-soft">
          Na Twoim profilu jest formularz. Gdy firma go wypełni, wiadomość pojawi się tutaj razem z adresem do
          odpowiedzi.
        </p>
        {isPublic ? <CopyLink path={path} /> : <ButtonLink href="/app/profil">Opublikuj profil</ButtonLink>}
      </Card>
    );
  }

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
      <ul
        className={cx(
          "flex h-fit flex-col overflow-hidden rounded-3xl border border-line bg-surface",
          open && "max-xl:hidden",
        )}
      >
        {messages.map((m) => (
          <li key={m.id} className="border-b border-line last:border-0">
            <button
              type="button"
              onClick={() => show(m)}
              aria-current={m.id === openId ? "true" : undefined}
              className={cx(
                "flex w-full cursor-pointer flex-col gap-1 px-5 py-4 text-left transition-colors -outline-offset-4",
                m.id === openId ? "bg-lilac" : "hover:bg-mist",
              )}
            >
              <span className="flex w-full items-center gap-2">
                {!m.read_at && (
                  <span className="size-2.5 shrink-0 rounded-full bg-violet">
                    <span className="sr-only">Nieprzeczytana</span>
                  </span>
                )}
                <span className={cx("min-w-0 truncate", m.read_at ? "font-semibold" : "font-extrabold")}>
                  {m.sender_name}
                </span>
                <span className="ml-auto shrink-0 text-sm text-dim">{when(m.created_at)}</span>
              </span>
              <span className="line-clamp-2 text-sm break-words text-ink-soft">{m.body}</span>
            </button>
          </li>
        ))}
      </ul>

      {open ? (
        <Card as="article" key={open.id} className="part-in h-fit gap-6">
          <Button variant="quiet" size="sm" onClick={() => setOpenId(null)} className="-ml-2 self-start xl:hidden">
            <ArrowLeft size={18} aria-hidden="true" />
            Wszystkie wiadomości
          </Button>
          <header className="flex flex-col gap-2">
            <h2 className="font-display text-2xl font-extrabold tracking-tight break-words">{open.sender_name}</h2>
            <p className="break-words text-ink-soft">
              {open.sender_email}, {when(open.created_at, true)}
            </p>
            {open.offer_title && <Badge className="max-w-full self-start truncate">{open.offer_title}</Badge>}
          </header>
          <p className="text-lg break-words whitespace-pre-line">{open.body}</p>
          <div className="flex flex-wrap gap-3">
            <ButtonLink
              href={`mailto:${open.sender_email}?subject=${encodeURIComponent(open.offer_title ? `Współpraca: ${open.offer_title}` : "Współpraca")}`}
            >
              Odpowiedz mailem
            </ButtonLink>
            <Button variant="danger" disabled={pending} onClick={() => remove(open)}>
              Usuń
            </Button>
          </div>
        </Card>
      ) : (
        <p className="hidden items-center justify-center rounded-3xl border border-dashed border-edge p-10 text-dim xl:flex">
          Wybierz wiadomość z listy
        </p>
      )}
    </div>
  );
}
