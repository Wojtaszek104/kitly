"use client";

import { useDraggable, useDroppable, type CollisionDetection } from "@dnd-kit/core";
import { ArrowDown, ArrowUp, Copy, Trash2 } from "lucide-react";
import { toRows } from "@/lib/builder/blocks";
import type { EditorAction, EditorState } from "@/lib/builder/editor-state";
import { SINGLE, type Block } from "@/lib/builder/schema";
import { cx } from "@/lib/cx";
import type { ProfileView } from "@/lib/profile";
import { CustomPage } from "./custom-page";
import { BLOCKS } from "./fields";

export const CANVAS = "canvas";
export type DropSide = "before" | "after";
export type DropTarget = { id: string; side: DropSide; axis: "x" | "y" };

/**
 * Cel upuszczenia: sekcja najbliżej kursora i jej strona. Połówki dzielą się na lewą i prawą część,
 * pełne wiersze na górną i dolną. Poza podglądem nie ma celu, więc upuszczenie nic nie robi.
 */
export const findDrop =
  (blocks: Block[]): CollisionDetection =>
  ({ pointerCoordinates: at, droppableRects, droppableContainers }) => {
    const canvas = droppableRects.get(CANVAS);
    if (!at || !canvas || at.x < canvas.left || at.x > canvas.right) return [];
    let best: { id: string; distance: number } | null = null;
    for (const { id } of blocks) {
      const r = droppableRects.get(id);
      if (!r) continue;
      const dx = Math.max(r.left - at.x, 0, at.x - r.right);
      const dy = Math.max(r.top - at.y, 0, at.y - r.bottom);
      const distance = dx + dy * 2;
      if (!best || distance < best.distance) best = { id, distance };
    }
    const id = best?.id ?? CANVAS;
    const r = droppableRects.get(id)!;
    const paired = toRows(blocks).some((row) => row.length === 2 && row.some((b) => b.id === id));
    const after = paired ? at.x > r.left + r.width / 2 : at.y > r.top + r.height / 2;
    const target: DropTarget = { id, side: after ? "after" : "before", axis: paired ? "x" : "y" };
    return [{ id, data: { droppableContainer: droppableContainers.find((c) => c.id === id), value: 1, target } }];
  };

type Props = {
  state: EditorState;
  view: ProfileView;
  contact: React.ReactNode;
  drop: DropTarget | null;
  dragging: string | null;
  dispatch: (action: EditorAction) => void;
  onSelect: (id: string | null) => void;
};

export function Canvas({ state, view, contact, drop, dragging, dispatch, onSelect }: Props) {
  const { setNodeRef } = useDroppable({ id: CANVAS });
  const { blocks } = state.layout;
  return (
    <div ref={setNodeRef} className="relative">
      <div className="still">
        <CustomPage
          layout={state.layout}
          p={view}
          contact={contact}
          editing
          wrap={(block, content, className) => (
            <BlockFrame
              key={block.id}
              block={block}
              className={className}
              selected={state.selected === block.id}
              faded={dragging === block.id}
              drop={drop?.id === block.id ? drop : null}
              first={blocks[0].id === block.id}
              last={blocks.at(-1)!.id === block.id}
              dispatch={dispatch}
              onSelect={onSelect}
            >
              {content}
            </BlockFrame>
          )}
        />
      </div>
      {blocks.length === 0 && (
        <p
          className={cx(
            "absolute inset-x-6 top-6 flex min-h-64 items-center justify-center rounded-2xl border-2 border-dashed p-6 text-center text-lg font-bold",
            drop ? "border-(--editor)" : "border-current",
          )}
        >
          Przeciągnij tu pierwszą sekcję albo kliknij ją na liście
        </p>
      )}
    </div>
  );
}

type FrameProps = {
  block: Block;
  className: string;
  selected: boolean;
  faded: boolean;
  drop: DropTarget | null;
  first: boolean;
  last: boolean;
  dispatch: (action: EditorAction) => void;
  onSelect: (id: string | null) => void;
  children: React.ReactNode;
};

/** Sekcja w edytorze: treść jest nieaktywna, a przykrywa ją przycisk do zaznaczania i przeciągania. */
function BlockFrame({
  block: b,
  className,
  selected,
  faded,
  drop,
  first,
  last,
  dispatch,
  onSelect,
  children,
}: FrameProps) {
  const { setNodeRef: dropRef } = useDroppable({ id: b.id });
  const { setNodeRef: dragRef, listeners } = useDraggable({ id: `block:${b.id}` });
  const { label } = BLOCKS[b.type];
  const tool =
    "flex size-9 cursor-pointer items-center justify-center rounded-lg hover:bg-black/20 disabled:opacity-40";

  return (
    <div ref={dropRef} data-block={b.type} className={cx(className, "group/block", faded && "opacity-40")}>
      <div inert className="h-full">
        {children}
      </div>
      <button
        ref={dragRef}
        type="button"
        {...listeners}
        aria-label={`Sekcja: ${label}`}
        aria-pressed={selected}
        onClick={() => onSelect(b.id)}
        onKeyDown={(e) => {
          if (e.key === "Delete" || e.key === "Backspace") dispatch({ type: "remove", id: b.id });
        }}
        className={cx(
          "absolute inset-0 z-10 cursor-grab touch-pan-y outline-2 -outline-offset-2 outline-(--editor) focus-visible:outline-solid active:cursor-grabbing",
          selected ? "outline-solid" : "outline-none hover:outline-dashed",
        )}
      />
      {selected ? (
        <div className="absolute top-0 right-0 z-20 flex items-center rounded-bl-xl bg-(--editor) p-0.5 font-sans text-white">
          <span className="px-2 text-sm font-bold max-sm:hidden">{label}</span>
          <button
            type="button"
            className={tool}
            aria-label="Przesuń wyżej"
            disabled={first}
            onClick={() => dispatch({ type: "nudge", id: b.id, by: -1 })}
          >
            <ArrowUp size={17} aria-hidden="true" />
          </button>
          <button
            type="button"
            className={tool}
            aria-label="Przesuń niżej"
            disabled={last}
            onClick={() => dispatch({ type: "nudge", id: b.id, by: 1 })}
          >
            <ArrowDown size={17} aria-hidden="true" />
          </button>
          {!SINGLE.includes(b.type) && (
            <button
              type="button"
              className={tool}
              aria-label="Powiel sekcję"
              onClick={() => dispatch({ type: "duplicate", id: b.id })}
            >
              <Copy size={17} aria-hidden="true" />
            </button>
          )}
          <button
            type="button"
            className={tool}
            aria-label="Usuń sekcję"
            onClick={() => dispatch({ type: "remove", id: b.id })}
          >
            <Trash2 size={17} aria-hidden="true" />
          </button>
        </div>
      ) : (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-0 z-20 hidden rounded-br-lg bg-(--editor) px-2 py-1 font-sans text-xs font-bold text-white group-hover/block:block"
        >
          {label}
        </span>
      )}
      {drop && (
        <span
          aria-hidden="true"
          data-drop={drop.side}
          className={cx(
            "pointer-events-none absolute z-30 rounded-full bg-(--editor)",
            drop.axis === "y" ? "inset-x-2 h-1.5" : "inset-y-2 w-1.5",
            drop.axis === "y" && (drop.side === "before" ? "-top-[3px]" : "-bottom-[3px]"),
            drop.axis === "x" && (drop.side === "before" ? "-left-[3px]" : "-right-[3px]"),
          )}
        />
      )}
    </div>
  );
}
