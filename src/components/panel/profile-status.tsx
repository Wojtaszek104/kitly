import { Badge } from "@/components/ui/badge";

export function ProfileStatus({ handle, isPublic }: { handle: string; isPublic: boolean }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <p className="min-w-0 font-display text-2xl font-extrabold tracking-tight break-words">briefkit.pl/@{handle}</p>
      <Badge tone={isPublic ? "leaf" : "lilac"}>{isPublic ? "Opublikowany" : "Szkic"}</Badge>
    </div>
  );
}
