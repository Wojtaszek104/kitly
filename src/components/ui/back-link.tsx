import { ArrowLeft } from "lucide-react";
import { ButtonLink } from "./button";

export function BackLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <ButtonLink href={href} variant="quiet" size="sm" className="-mb-4 -ml-4 self-start">
      <ArrowLeft size={18} aria-hidden="true" />
      {children}
    </ButtonLink>
  );
}
