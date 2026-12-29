import Link from "next/link";

export function AuthHeading({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <h1 className="font-display text-4xl font-extrabold tracking-tight sm:text-5xl">{title}</h1>
      {children && <p className="text-lg text-ink-soft">{children}</p>}
    </div>
  );
}

export function AuthSwitch({ question, href, label }: { question?: string; href: string; label: string }) {
  return (
    <p className="text-ink-soft">
      {question && `${question} `}
      <Link href={href} className="font-semibold text-link hover:underline">
        {label}
      </Link>
    </p>
  );
}
