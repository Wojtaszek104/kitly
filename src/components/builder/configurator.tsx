"use client";

import {
  DndContext,
  DragOverlay,
  MouseSensor,
  TouchSensor,
  useSensor,
  useSensors,
  type DragMoveEvent,
} from "@dnd-kit/core";
import { ArrowLeft, Eye, Monitor, PencilLine, Redo2, Smartphone, Undo2 } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useReducer, useRef, useState, useTransition } from "react";
import { saveLayout, applyCustomLayout } from "@/app/app/konfigurator/actions";
import { ContactForm } from "@/components/profile/contact-form";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { editorReducer, initEditor, type EditorAction } from "@/lib/builder/editor-state";
import type { BlockType, Layout } from "@/lib/builder/schema";
import { cx } from "@/lib/cx";
import type { ProfileView } from "@/lib/profile";
import { Canvas, CANVAS, findDrop, type DropTarget } from "./canvas";
import { CustomPage } from "./custom-page";
import { BLOCKS } from "./fields";
import { BlockInspector, PageInspector } from "./inspector";
import { Palette } from "./palette";
import { PremiumDialog } from "./premium-dialog";
import { clearDraft, readDraft, useDraftSaving } from "./use-draft";

export type ConfiguratorProps = {
  userId: string;
  view: ProfileView;
  /** Układ zapisany w bazie albo null przy pierwszym wejściu. */
  saved: Layout | null;
  /** Od czego zacząć: zapisany układ albo wybrany szablon. */
  initial: Layout;
  premium: boolean;
  /** Czy profil pokazuje teraz własny układ. */
  live: boolean;
};

type Pane = "blocks" | "page" | "settings";
const PANES: [Pane, string][] = [
  ["blocks", "Sekcje"],
  ["page", "Strona"],
  ["settings", "Ustawienia"],
];

const same = (a: Layout | null, b: Layout) => JSON.stringify(a) === JSON.stringify(b);

export function Configurator({ userId, view, saved: savedInDb, initial, premium, live: liveInDb }: ConfiguratorProps) {
  const [state, rawDispatch] = useReducer(editorReducer, initial, initEditor);
  const [saved, setSaved] = useState(savedInDb);
  const [live, setLive] = useState(liveInDb);
  const [draft, setDraft] = useState(() => {
    const d = readDraft(view.handle);
    return d && !same(savedInDb, d) && !same(initial, d) ? d : null;
  });
  const [pane, setPane] = useState<Pane>("page");
  const [phone, setPhone] = useState(false);
  const [preview, setPreview] = useState(false);
  const [message, setMessage] = useState<{ error?: string; ok?: string }>({});
  const [pending, startTransition] = useTransition();
  const [dragging, setDragging] = useState<string | null>(null);
  const [drop, setDrop] = useState<DropTarget | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);

  const { layout, selected } = state;
  const block = layout.blocks.find((b) => b.id === selected);
  const touched = state.past.length > 0;
  const dirty = touched && !same(saved, layout);
  useDraftSaving(view.handle, layout, dirty);

  const dispatch = (action: EditorAction) => {
    rawDispatch(action);
    if (action.type !== "select") setMessage({});
  };
  const select = (id: string | null) => {
    rawDispatch({ type: "select", id });
    if (id) setPane("settings");
  };

  // Cofanie z klawiatury działa też w polach, bo tam wbudowane cofanie przeglądarki psułoby stan edytora.
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") return rawDispatch({ type: "select", id: null });
      if (!(e.ctrlKey || e.metaKey) || !["z", "y"].includes(e.key.toLowerCase())) return;
      e.preventDefault();
      rawDispatch({ type: e.shiftKey || e.key.toLowerCase() === "y" ? "redo" : "undo" });
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  function save() {
    if (!premium) return dialog.current?.showModal();
    startTransition(async () => {
      const res = await saveLayout(layout);
      if (res.error) return setMessage({ error: res.error });
      setSaved(layout);
      clearDraft(view.handle);
      setMessage({
        ok: live ? "Zapisane. Zmiany są już na profilu." : "Zapisane, ale profil pokazuje jeszcze gotowy szablon.",
      });
    });
  }

  function apply() {
    startTransition(async () => {
      const res = await applyCustomLayout();
      if (res.error) return setMessage({ error: res.error });
      setLive(true);
      setMessage({ ok: "Gotowe. Profil pokazuje już Twój układ." });
    });
  }

  // ---------- Przeciąganie ----------
  // Mysz: ruch o 6 px odróżnia przeciąganie od kliknięcia. Dotyk: przytrzymanie, żeby dało się przewijać.
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 220, tolerance: 8 } }),
  );
  const collision = useMemo(() => findDrop(layout.blocks), [layout.blocks]);

  function onDragMove(e: DragMoveEvent) {
    const next = (e.collisions?.[0]?.data?.target as DropTarget | undefined) ?? null;
    setDrop((old) => (old?.id === next?.id && old?.side === next?.side && old?.axis === next?.axis ? old : next));
  }
  function endDrag(id: string | null) {
    if (id && drop) {
      const at = layout.blocks.findIndex((b) => b.id === drop.id);
      const index = drop.id === CANVAS ? layout.blocks.length : at + (drop.side === "after" ? 1 : 0);
      const [kind, value] = id.split(":");
      if (kind === "new") dispatch({ type: "add", block: value as BlockType, index });
      else dispatch({ type: "move", id: value, index });
      setPane("settings");
    }
    setDragging(null);
    setDrop(null);
  }

  function addByClick(type: BlockType) {
    const at = layout.blocks.findIndex((b) => b.id === selected);
    dispatch({ type: "add", block: type, index: at < 0 ? layout.blocks.length : at + 1 });
    setPane("settings");
  }

  // Nowa albo wybrana sekcja przewija się do widoku.
  const canvas = useRef<HTMLDivElement>(null);
  const count = layout.blocks.length;
  useEffect(() => {
    canvas.current?.querySelector('[aria-pressed="true"]')?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [selected, count]);

  const contact = (
    <ContactForm handle={view.handle} name={view.name} email={view.email} offers={view.offers} disabled />
  );
  const hasContact = layout.blocks.some((b) => b.type === "contact");
  const dragged =
    dragging &&
    BLOCKS[
      (dragging.startsWith("new:")
        ? dragging.slice(4)
        : layout.blocks.find((b) => `block:${b.id}` === dragging)?.type) as BlockType
    ];

  const icon =
    "flex size-10 cursor-pointer items-center justify-center rounded-lg hover:bg-lilac disabled:cursor-default disabled:opacity-35";

  return (
    <div className="fixed inset-0 flex flex-col" style={{ "--editor": "var(--color-violet)" } as React.CSSProperties}>
      <header className="z-40 flex min-h-16 flex-wrap items-center gap-x-2 gap-y-1 border-b border-line bg-surface px-3 py-2 sm:px-4">
        <Link
          href="/app/szablony"
          onNavigate={(e) => {
            if (
              dirty &&
              !window.confirm("Masz niezapisane zmiany. Zostaną w tej przeglądarce, ale nie na profilu. Wyjść?")
            )
              e.preventDefault();
          }}
          aria-label="Wróć do szablonów"
          className={icon}
        >
          <ArrowLeft size={20} aria-hidden="true" />
        </Link>
        <h1 className="font-display text-lg font-extrabold max-md:sr-only">Konfigurator</h1>
        {!premium && (
          <Badge tone="tag" className="max-sm:hidden">
            Premium
          </Badge>
        )}

        <div className="flex items-center md:mx-auto">
          <button
            type="button"
            className={icon}
            aria-label="Cofnij"
            title="Cofnij (Ctrl+Z)"
            disabled={state.past.length === 0}
            onClick={() => dispatch({ type: "undo" })}
          >
            <Undo2 size={19} aria-hidden="true" />
          </button>
          <button
            type="button"
            className={icon}
            aria-label="Ponów"
            title="Ponów (Ctrl+Y)"
            disabled={state.future.length === 0}
            onClick={() => dispatch({ type: "redo" })}
          >
            <Redo2 size={19} aria-hidden="true" />
          </button>
          <span className="mx-1 h-6 border-l border-line max-lg:hidden" />
          <button
            type="button"
            className={cx(icon, "max-lg:hidden", !phone && "bg-lilac")}
            aria-label="Widok komputera"
            aria-pressed={!phone}
            onClick={() => setPhone(false)}
          >
            <Monitor size={19} aria-hidden="true" />
          </button>
          <button
            type="button"
            className={cx(icon, "max-lg:hidden", phone && "bg-lilac")}
            aria-label="Widok telefonu"
            aria-pressed={phone}
            onClick={() => setPhone(true)}
          >
            <Smartphone size={19} aria-hidden="true" />
          </button>
        </div>

        <div className="ml-auto flex items-center gap-1 md:ml-0 md:gap-2">
          <ThemeToggle className="max-sm:hidden" />
          <Button
            variant="plain"
            size="sm"
            aria-pressed={preview}
            onClick={() => setPreview(!preview)}
            className="max-sm:px-3"
          >
            {preview ? <PencilLine size={17} aria-hidden="true" /> : <Eye size={17} aria-hidden="true" />}
            {preview ? "Edytuj" : "Podgląd"}
          </Button>
          <Button size="sm" onClick={save} disabled={pending || (premium && saved !== null && same(saved, layout))}>
            {pending ? "Zapisuję…" : "Zapisz"}
          </Button>
        </div>
      </header>

      <Notices
        message={message}
        canApply={premium && !live && saved !== null && !dirty}
        pending={pending}
        onApply={apply}
        path={live ? `/@${view.handle}` : null}
        draft={draft !== null && !touched}
        onRestore={() => {
          if (draft) dispatch({ type: "replace", layout: draft });
          setDraft(null);
        }}
        onDiscard={() => {
          clearDraft(view.handle);
          setDraft(null);
        }}
      />

      {preview ? (
        <main className="relative min-h-0 flex-1 overflow-y-auto" aria-label="Podgląd strony">
          <div className={cx("mx-auto", phone && "max-w-[390px]")}>
            <CustomPage layout={layout} p={view} contact={contact} />
          </div>
        </main>
      ) : (
        <DndContext
          id="konfigurator"
          sensors={sensors}
          collisionDetection={collision}
          onDragStart={(e) => setDragging(String(e.active.id))}
          onDragMove={onDragMove}
          onDragEnd={(e) => endDrag(String(e.active.id))}
          onDragCancel={() => endDrag(null)}
        >
          <div className="grid min-h-0 flex-1 max-lg:grid-rows-[minmax(0,1fr)_auto] lg:grid-cols-[15.5rem_minmax(0,1fr)_19rem]">
            <aside
              aria-label="Sekcje do dodania"
              className={cx(
                "relative overflow-y-auto border-r border-line bg-surface",
                pane !== "blocks" && "max-lg:hidden",
              )}
            >
              <Palette blocks={layout.blocks} onAdd={addByClick} />
            </aside>

            <main
              ref={canvas}
              aria-label="Twoja strona"
              className={cx("relative overflow-y-auto bg-mist p-3 lg:p-5", pane !== "page" && "max-lg:hidden")}
              onClick={(e) => e.target === e.currentTarget && select(null)}
            >
              <div
                className={cx(
                  "mx-auto overflow-clip rounded-2xl border border-line transition-[max-width] duration-300 ease-(--ease-out-soft)",
                  phone ? "max-w-[390px]" : "max-w-[1240px]",
                )}
              >
                <Canvas
                  state={state}
                  view={view}
                  contact={contact}
                  drop={drop}
                  dragging={dragging?.startsWith("block:") ? dragging.slice(6) : null}
                  dispatch={dispatch}
                  onSelect={select}
                />
              </div>
            </main>

            <aside
              aria-label="Ustawienia"
              className={cx(
                "relative overflow-y-auto border-l border-line bg-surface",
                pane !== "settings" && "max-lg:hidden",
              )}
            >
              <div className="sticky top-0 z-10 flex min-h-14 items-center justify-between gap-3 border-b border-line bg-surface px-5">
                <h2 className="font-display text-xl font-extrabold">
                  {block ? BLOCKS[block.type].label : "Cała strona"}
                </h2>
                {block && (
                  <button
                    type="button"
                    onClick={() => select(null)}
                    className="cursor-pointer text-sm font-bold text-link hover:underline"
                  >
                    Cała strona
                  </button>
                )}
              </div>
              {!hasContact && (
                <div className="px-5 pt-5">
                  <Alert tone="notice">Na stronie nie ma sekcji Kontakt, więc marka nie wyśle Ci wiadomości.</Alert>
                </div>
              )}
              {block ? (
                <BlockInspector key={block.id} block={block} theme={layout.theme} userId={userId} dispatch={dispatch} />
              ) : (
                <PageInspector theme={layout.theme} dispatch={dispatch} />
              )}
            </aside>

            <nav
              aria-label="Widok konfiguratora"
              className="grid grid-cols-3 border-t border-line bg-surface lg:hidden"
            >
              {PANES.map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  aria-pressed={pane === id}
                  onClick={() => setPane(id)}
                  className={cx(
                    "min-h-14 cursor-pointer text-sm font-bold",
                    pane === id ? "text-link" : "text-ink-soft",
                  )}
                >
                  {label}
                </button>
              ))}
            </nav>
          </div>
          <DragOverlay dropAnimation={null}>
            {dragged && (
              <span className="flex w-fit cursor-grabbing items-center gap-2 rounded-xl bg-violet px-4 py-3 font-bold whitespace-nowrap text-on-violet shadow-2xl">
                <dragged.icon size={18} aria-hidden="true" />
                {dragged.label}
              </span>
            )}
          </DragOverlay>
        </DndContext>
      )}
      <PremiumDialog ref={dialog} />
    </div>
  );
}

function Notices({
  message,
  canApply,
  pending,
  onApply,
  path,
  draft,
  onRestore,
  onDiscard,
}: {
  message: { error?: string; ok?: string };
  canApply: boolean;
  pending: boolean;
  onApply: () => void;
  path: string | null;
  draft: boolean;
  onRestore: () => void;
  onDiscard: () => void;
}) {
  if (!draft && !message.error && !message.ok && !canApply) return null;
  return (
    <div
      role="status"
      className="flex min-h-12 flex-wrap items-center justify-center gap-x-4 gap-y-1 border-b border-line bg-lilac px-4 py-1 text-center text-sm font-bold"
    >
      {draft ? (
        <>
          W tej przeglądarce jest niezapisany projekt.
          <span className="flex">
            <Button size="sm" variant="quiet" onClick={onRestore}>
              Przywróć
            </Button>
            <Button size="sm" variant="danger" onClick={onDiscard}>
              Usuń
            </Button>
          </span>
        </>
      ) : message.error ? (
        <span className="text-danger">{message.error}</span>
      ) : (
        <>
          {message.ok ?? "Profil pokazuje teraz gotowy szablon."}
          {canApply && (
            <Button size="sm" disabled={pending} onClick={onApply}>
              Ustaw na profilu
            </Button>
          )}
          {path && (
            <Link href={path} target="_blank" className="text-link-deep underline">
              Zobacz profil
            </Link>
          )}
        </>
      )}
    </div>
  );
}
