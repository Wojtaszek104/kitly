import { finishSignIn } from "@/lib/auth-return";
import { parseFirstOffer, setOfferParams } from "@/lib/first-offer";
import { handleSchema } from "@/lib/handle";

/** Google nie przeniesie wybranego nicku, stawki i typu konta, więc wracają w adresie. Ekran startowy pokazuje je do potwierdzenia. */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const nick = handleSchema.safeParse(searchParams.get("nick"));
  const offer = parseFirstOffer(searchParams.get("oferta"), searchParams.get("cena"));
  const start = new URLSearchParams();
  if (nick.success) start.set("nick", nick.data);
  if (offer) setOfferParams(start, offer);
  if (searchParams.get("typ") === "firma") start.set("typ", "firma");
  return finishSignIn(request, start.size ? `/app/start?${start}` : "/app", { signup: true });
}
