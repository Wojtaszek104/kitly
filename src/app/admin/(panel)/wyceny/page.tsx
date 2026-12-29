import type { Metadata } from "next";
import { AdminTitle } from "@/components/admin/admin-title";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { relativeDay } from "@/lib/admin";
import { requireStaff } from "@/lib/session";
import { handleQuote } from "./actions";

export const instant = false;
export const metadata: Metadata = { title: "Wyceny – briefkit" };

type QuoteRow = {
  id: string;
  name: string;
  email: string;
  profile_url: string;
  note: string;
  estimate: string;
  answered_at: string | null;
  created_at: string;
};

export default async function QuotesPage() {
  const { supabase } = await requireStaff();
  const { data, error } = await supabase
    .from("quote_requests")
    .select("*")
    .order("answered_at", { ascending: false, nullsFirst: true })
    .order("created_at", { ascending: false })
    .limit(100)
    .returns<QuoteRow[]>();
  if (error) console.error("[wyceny] Supabase error:", error);

  return (
    <div className="flex max-w-4xl flex-col gap-6">
      <AdminTitle hint="Prośby o ręczną wycenę ze strony z kalkulatorem. Czekające są na górze.">Wyceny</AdminTitle>
      {error && <Alert>Nie udało się wczytać zgłoszeń. Spróbuj ponownie.</Alert>}
      {data?.length === 0 && <p className="text-ink-soft">Nikt jeszcze nie poprosił o wycenę.</p>}
      <ul className="flex flex-col">
        {data?.map((q) => (
          <li key={q.id} className="grid gap-5 border-t border-line py-6 md:grid-cols-[minmax(0,1fr)_18rem]">
            <div className="flex min-w-0 flex-col items-start gap-3">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <h2 className="text-lg font-bold">{q.name}</h2>
                <Badge tone={q.answered_at ? "leaf" : "tag"}>{q.answered_at ? "Odpowiedziano" : "Czeka"}</Badge>
                <span className="text-sm text-dim">{relativeDay(q.created_at)}</span>
              </div>
              <a
                href={q.profile_url}
                target="_blank"
                rel="noopener noreferrer nofollow"
                className="max-w-full font-semibold break-all text-link hover:underline"
              >
                {q.profile_url}
              </a>
              <p className="max-w-full break-words whitespace-pre-line">{q.note}</p>
              <div className="flex flex-wrap items-center gap-2">
                <a
                  href={`mailto:${encodeURIComponent(q.email)}?subject=${encodeURIComponent("Wycena współpracy, briefkit")}`}
                  className="flex min-h-11 items-center rounded-xl bg-violet px-4 text-sm font-bold text-on-violet hover:bg-violet-deep"
                >
                  Odpisz na {q.email}
                </a>
                <form action={handleQuote} className="flex flex-wrap gap-2">
                  <input type="hidden" name="id" value={q.id} />
                  <Button
                    type="submit"
                    name="do"
                    value={q.answered_at ? "waiting" : "answered"}
                    variant="plain"
                    size="sm"
                  >
                    {q.answered_at ? "Przywróć do czekających" : "Oznacz jako odpowiedziane"}
                  </Button>
                  {q.answered_at && (
                    <Button type="submit" name="do" value="delete" variant="danger" size="sm">
                      Usuń
                    </Button>
                  )}
                </form>
              </div>
            </div>
            <p className="self-start rounded-xl bg-lilac p-4 text-sm break-words whitespace-pre-line">{q.estimate}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
