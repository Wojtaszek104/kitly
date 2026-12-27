import { ThemeToggle } from "@/components/theme/theme-toggle";
import { KitCard } from "@/components/kit/kit-card";
import { SAMPLE_KIT } from "@/components/kit/sample";
import { Logo } from "@/components/brand/logo";

export function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-2">
      <main className="flex flex-col gap-12 px-5 py-6 sm:px-10">
        <div className="flex items-center justify-between">
          <Logo />
          <ThemeToggle />
        </div>
        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center pb-24">{children}</div>
      </main>
      <aside className="hidden items-center justify-center overflow-hidden bg-violet p-10 lg:flex" aria-hidden="true">
        <div className="rise w-full max-w-sm rotate-3" style={{ "--i": 2 } as React.CSSProperties}>
          <KitCard kit={SAMPLE_KIT} />
        </div>
      </aside>
    </div>
  );
}
