import { Badge } from "@/components/ui/badge";
import { STATUS, type Collaboration } from "@/lib/collaborations";

export type Side = "company" | "creator";

export function StatusBadge({ status, side }: { status: Collaboration["status"]; side: Side }) {
  const { label, tone } = STATUS[status];
  return <Badge tone={tone}>{status === "invited" && side === "creator" ? "Czeka na Ciebie" : label}</Badge>;
}
