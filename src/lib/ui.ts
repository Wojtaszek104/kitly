// Wspólne klasy Tailwind. Kolory i fonty są w globals.css.
export const inputCls =
  "h-12 w-full min-w-0 rounded-xl border border-line bg-white px-4 text-base font-normal text-ink transition-[border-color,box-shadow] duration-200 placeholder:text-edge hover:border-edge focus:border-violet focus:shadow-[0_0_0_4px_var(--color-lilac)] focus:outline-none";
export const labelCls = "flex flex-col gap-1.5 text-sm font-semibold text-ink-soft";
export const cardCls = "flex flex-col gap-4 rounded-3xl border border-line bg-white p-5 sm:p-6";
const btn =
  "inline-flex h-12 items-center justify-center rounded-xl px-6 font-semibold transition-[background-color,border-color,transform] duration-200 active:scale-[0.98] disabled:opacity-60";
export const violetBtn = `${btn} bg-violet text-white hover:bg-violet-deep`;
export const plainBtn = `${btn} border border-line bg-white text-ink hover:border-edge`;
export const addBtnCls =
  "inline-flex h-12 items-center justify-center gap-2 rounded-2xl border border-dashed border-edge px-4 font-semibold text-ink-soft transition-colors duration-200 hover:border-violet hover:bg-lilac hover:text-violet-deep";
export const primaryBtnCls = `${violetBtn} flex-[2]`;
export const secondaryBtnCls = `${plainBtn} flex-1`;
export const displayFont = "font-(family-name:--font-display)";
