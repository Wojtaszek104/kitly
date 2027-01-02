import { finishSignIn } from "@/lib/auth-return";
import { handleSchema } from "@/lib/handle";

/** Google nie przeniesie wybranego nicku i typu konta, więc wracają w adresie. Ekran startowy pokazuje je do potwierdzenia. */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const nick = handleSchema.safeParse(searchParams.get("nick"));
  const start = new URLSearchParams();
  if (nick.success) start.set("nick", nick.data);
  if (searchParams.get("typ") === "firma") start.set("typ", "firma");
  return finishSignIn(request, start.size ? `/app/start?${start}` : "/app", { signup: true });
}
