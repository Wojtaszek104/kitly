import { resultStats, type Collaboration } from "@/lib/collaborations";

export function ResultStats({ list }: { list: Collaboration[] }) {
  return (
    <dl className="grid grid-cols-2 gap-x-6 gap-y-7 rounded-3xl bg-night p-6 text-white sm:p-8 xl:grid-cols-4">
      {resultStats(list).map(([label, value]) => (
        <div key={label} className="flex min-w-0 flex-col-reverse justify-end gap-1">
          <dt className="text-sm font-semibold text-on-night">{label}</dt>
          <dd className="font-display text-2xl leading-none font-black tracking-tight break-words sm:text-4xl">
            {value}
          </dd>
        </div>
      ))}
    </dl>
  );
}
