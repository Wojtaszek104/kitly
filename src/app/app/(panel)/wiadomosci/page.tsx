import type { Metadata } from "next";
import { Inbox } from "@/components/panel/inbox";
import { Alert } from "@/components/ui/alert";
import { PageTitle } from "@/components/ui/heading";
import { requireProfile } from "@/lib/session";

export const instant = false;
export const metadata: Metadata = { title: "Wiadomości – briefkit" };

export default async function MessagesPage() {
  const { supabase, profile } = await requireProfile();
  const { data, error } = await supabase
    .from("messages")
    .select("id, sender_name, sender_email, offer_title, body, read_at, created_at")
    .order("created_at", { ascending: false })
    .limit(200);
  if (error) console.error("[wiadomosci] Supabase error:", error);

  return (
    <div className="flex flex-col gap-8">
      <PageTitle>Wiadomości</PageTitle>
      {data ? (
        <Inbox messages={data} path={`/@${profile.handle}`} isPublic={profile.is_public} />
      ) : (
        <Alert>Skrzynka jest chwilowo niedostępna. Spróbuj ponownie później.</Alert>
      )}
    </div>
  );
}
