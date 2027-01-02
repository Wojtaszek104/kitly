import { PriceTag } from "@/components/brand/price-tag";
import type { FirstOffer } from "@/lib/first-offer";

const pl = new Intl.NumberFormat("pl-PL", { useGrouping: "always" });

/** Stawka z kalkulatora, pokazana przed założeniem konta i przed zapisaniem profilu. */
export function OfferNote({ offer }: { offer: FirstOffer }) {
  return (
    <div className="flex flex-col gap-2 rounded-2xl bg-lilac p-4">
      <p className="text-sm text-ink-soft">Ten pakiet dodamy do Twojej oferty:</p>
      <p className="flex flex-wrap items-center justify-between gap-3 font-semibold">
        {offer.title}
        <PriceTag>{`od ${pl.format(offer.price)} zł`}</PriceTag>
      </p>
    </div>
  );
}
