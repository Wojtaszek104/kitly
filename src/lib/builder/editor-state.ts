import { canAdd, makeBlock, newId } from "./blocks";
import { SINGLE, type Block, type BlockStyle, type BlockType, type Layout, type PageTheme } from "./schema";

const HISTORY = 100;

export type EditorState = {
  layout: Layout;
  selected: string | null;
  past: Layout[];
  future: Layout[];
  /** Ostatnio zmieniane pole. Pisanie w jednym polu to jeden krok cofania, a nie krok na literę. */
  lastField: string | null;
};

export type EditorAction =
  | { type: "add"; block: BlockType; index: number }
  | { type: "move"; id: string; index: number }
  | { type: "nudge"; id: string; by: -1 | 1 }
  | { type: "style"; id: string; patch: Partial<BlockStyle> }
  | { type: "props"; id: string; patch: Record<string, unknown> }
  | { type: "duplicate"; id: string }
  | { type: "remove"; id: string }
  | { type: "theme"; patch: Partial<PageTheme> }
  | { type: "replace"; layout: Layout }
  | { type: "select"; id: string | null }
  | { type: "undo" }
  | { type: "redo" };

export const initEditor = (layout: Layout): EditorState => ({
  layout,
  selected: null,
  past: [],
  future: [],
  lastField: null,
});

export function editorReducer(state: EditorState, action: EditorAction): EditorState {
  const { layout } = state;
  const { blocks } = layout;

  const commit = (next: Layout, extra: { selected?: string | null; field?: string } = {}): EditorState => {
    const sameField = extra.field !== undefined && extra.field === state.lastField;
    return {
      layout: next,
      selected: extra.selected === undefined ? state.selected : extra.selected,
      past: sameField ? state.past : [...state.past, layout].slice(-HISTORY),
      future: [],
      lastField: extra.field ?? null,
    };
  };
  const withBlocks = (list: Block[]) => ({ ...layout, blocks: list });
  const patchBlock = (id: string, patch: (b: Block) => Block, field: string) =>
    commit(withBlocks(blocks.map((b) => (b.id === id ? patch(b) : b))), { field });
  /** Po cofnięciu zaznaczona sekcja może już nie istnieć. */
  const keepSelected = (next: Layout) => (next.blocks.some((b) => b.id === state.selected) ? state.selected : null);

  switch (action.type) {
    case "add": {
      if (!canAdd(blocks, action.block)) return state;
      const block = makeBlock(action.block);
      return commit(withBlocks(blocks.toSpliced(action.index, 0, block)), { selected: block.id });
    }
    case "move": {
      const from = blocks.findIndex((b) => b.id === action.id);
      // Indeks celu liczony jest przed wyjęciem sekcji, więc przy ruchu w dół przesuwa się o jeden.
      const to = action.index > from ? action.index - 1 : action.index;
      if (from < 0 || to === from) return { ...state, selected: action.id };
      return commit(withBlocks(blocks.toSpliced(from, 1).toSpliced(to, 0, blocks[from])), { selected: action.id });
    }
    case "nudge": {
      const from = blocks.findIndex((b) => b.id === action.id);
      const to = from + action.by;
      if (from < 0 || to < 0 || to >= blocks.length) return state;
      return commit(withBlocks(blocks.toSpliced(from, 1).toSpliced(to, 0, blocks[from])));
    }
    case "style":
      return patchBlock(action.id, (b) => ({ ...b, ...action.patch }), `${action.id}:${Object.keys(action.patch)}`);
    case "props":
      return patchBlock(
        action.id,
        (b) => ({ ...b, props: { ...b.props, ...action.patch } }) as Block,
        `${action.id}:props:${Object.keys(action.patch)}`,
      );
    case "duplicate": {
      const i = blocks.findIndex((b) => b.id === action.id);
      if (i < 0 || SINGLE.includes(blocks[i].type) || !canAdd(blocks, blocks[i].type)) return state;
      const copy = { ...structuredClone(blocks[i]), id: newId() };
      return commit(withBlocks(blocks.toSpliced(i + 1, 0, copy)), { selected: copy.id });
    }
    case "remove":
      return commit(withBlocks(blocks.filter((b) => b.id !== action.id)), { selected: null });
    case "theme":
      return commit(
        { ...layout, theme: { ...layout.theme, ...action.patch } },
        { field: `theme:${Object.keys(action.patch)}` },
      );
    case "replace":
      return commit(action.layout, { selected: null });
    case "select":
      return { ...state, selected: action.id, lastField: null };
    case "undo": {
      const previous = state.past.at(-1);
      if (!previous) return state;
      return {
        layout: previous,
        selected: keepSelected(previous),
        past: state.past.slice(0, -1),
        future: [layout, ...state.future],
        lastField: null,
      };
    }
    case "redo": {
      const [next, ...future] = state.future;
      if (!next) return state;
      return { layout: next, selected: keepSelected(next), past: [...state.past, layout], future, lastField: null };
    }
  }
}
