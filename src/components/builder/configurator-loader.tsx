"use client";

import dynamic from "next/dynamic";
import type { ConfiguratorProps } from "./configurator";

/** Edytor działa tylko w przeglądarce: czyta niezapisany projekt z jej pamięci i mierzy elementy przy przeciąganiu. */
const Configurator = dynamic(() => import("./configurator").then((m) => m.Configurator), {
  ssr: false,
  loading: () => (
    <p className="flex min-h-dvh items-center justify-center font-bold text-dim">Otwieram konfigurator…</p>
  ),
});

export function ConfiguratorLoader(props: ConfiguratorProps) {
  return <Configurator {...props} />;
}
