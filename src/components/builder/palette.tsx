"use client";

import { useDraggable } from "@dnd-kit/core";
import { canAdd } from "@/lib/builder/blocks";
import type { Block, BlockType } from "@/lib/builder/schema";
import { cx } from "@/lib/cx";
import { BLOCK_TYPES, BLOCKS, GROUPS } from "./fields";

export function Palette({ blocks, onAdd }: { blocks: Block[]; onAdd: (type: BlockType) => void }) {
  return (
    <div className="flex flex-col gap-6 p-4">
      <p className="px-1 text-sm text-ink-soft">Przeciągnij sekcję na stronę albo ją kliknij.</p>
      {GROUPS.map((g) => (
        <section key={g.id}>
          <h3 className="mb-2 px-1 font-display text-base font-extrabold">{g.label}</h3>
          <ul className="flex flex-col gap-1">
            {BLOCK_TYPES.filter((t) => BLOCKS[t].group === g.id).map((t) => (
              <li key={t}>
                <PaletteItem type={t} disabled={!canAdd(blocks, t)} onAdd={onAdd} />
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

function PaletteItem({
  type,
  disabled,
  onAdd,
}: {
  type: BlockType;
  disabled: boolean;
  onAdd: (type: BlockType) => void;
}) {
  const { setNodeRef, listeners } = useDraggable({ id: `new:${type}`, disabled });
  const { icon: Icon, label, hint } = BLOCKS[type];
  return (
    <button
      ref={setNodeRef}
      type="button"
      {...listeners}
      disabled={disabled}
      onClick={() => onAdd(type)}
      className={cx(
        "flex min-h-13 w-full touch-pan-y items-center gap-3 rounded-xl px-2 text-left transition-colors",
        disabled ? "opacity-50" : "cursor-grab hover:bg-lilac active:cursor-grabbing",
      )}
    >
      <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-lilac text-link-deep">
        <Icon size={20} aria-hidden="true" />
      </span>
      <span className="min-w-0">
        <span className="block leading-tight font-bold">{label}</span>
        <span className="block text-sm leading-tight text-dim">{disabled ? "Już jest na stronie" : hint}</span>
      </span>
    </button>
  );
}
