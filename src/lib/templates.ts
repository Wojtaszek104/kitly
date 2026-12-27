export const TEMPLATES = [
  { id: "karta", name: "Karta", hint: "Ty po lewej, oferta po prawej. Dobry na start." },
  { id: "minimal", name: "Minimal", hint: "Jedna spokojna kolumna. Liczy się treść." },
  { id: "kolumna", name: "Wyrazisty", hint: "Duże nazwisko na ciemnym tle i mocne liczby." },
] as const;

export type TemplateId = (typeof TEMPLATES)[number]["id"];

export const isTemplate = (v: unknown): v is TemplateId => TEMPLATES.some((t) => t.id === v);
