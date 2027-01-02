import { finishSignIn } from "@/lib/auth-return";

/** Link z maila przy zapomnianym haśle: po wejściu od razu ustawia się nowe. */
export async function GET(request: Request) {
  return finishSignIn(request, "/nowe-haslo");
}
