import { finishSignIn } from "@/lib/auth-return";

/** Link z maila przy zakładaniu konta i przy zapomnianym haśle: po wejściu od razu ustawia się hasło. */
export async function GET(request: Request) {
  return finishSignIn(request, "/nowe-haslo");
}
