import { ThemeToggle } from "@/components/theme/theme-toggle";
import { Logo } from "@/components/brand/logo";
import { Avatar } from "@/components/ui/avatar";
import { Button, ButtonLink } from "@/components/ui/button";
import { signOut } from "@/app/app/actions";
import { cx } from "@/lib/cx";
import type { NavItem } from "@/lib/nav";
import { PanelNav } from "./panel-nav";

type Props = {
  nav: NavItem[];
  home: string;
  tag?: string;
  user: { name: string; role: string; avatarUrl?: string | null };
  /** Przejście do drugiego panelu, gdy konto ma dwa. */
  switchTo?: { href: string; label: string };
  wide?: boolean;
  children: React.ReactNode;
};

/** Wspólny szkielet paneli: menu po lewej, na telefonie pasek na dole. */
export function PanelShell({ nav, home, tag, user, switchTo, wide = false, children }: Props) {
  return (
    <div className={cx("min-h-dvh lg:grid lg:grid-cols-[16rem_minmax(0,1fr)]", wide && "bg-surface")}>
      <aside className="border-line bg-surface max-lg:border-b lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col lg:gap-8 lg:border-r lg:p-4">
        <div className="flex h-16 items-center justify-between gap-3 px-5 lg:h-auto lg:px-3 lg:pt-3">
          <span className="flex items-center gap-3">
            <Logo href={home} />
            {tag && (
              <span className="max-sm:hidden rounded-md bg-ink px-2 py-0.5 text-xs font-bold text-surface">{tag}</span>
            )}
          </span>
          <span className="flex items-center lg:hidden">
            <ThemeToggle />
            {switchTo && (
              <ButtonLink href={switchTo.href} variant="quiet" size="sm">
                {switchTo.label}
              </ButtonLink>
            )}
            <form action={signOut}>
              <Button type="submit" variant="quiet" size="sm" className="-mr-3">
                Wyloguj
              </Button>
            </form>
          </span>
        </div>

        <PanelNav items={nav} />

        <div className="hidden flex-col gap-1 border-t border-line pt-4 lg:flex">
          <div className="mb-2 flex items-center gap-3 px-3">
            <Avatar src={user.avatarUrl ?? null} name={user.name} className="size-10" />
            <div className="min-w-0">
              <p className="truncate font-bold">{user.name}</p>
              <p className="truncate text-sm text-dim">{user.role}</p>
            </div>
          </div>
          {switchTo && (
            <ButtonLink href={switchTo.href} variant="quiet" size="sm" className="justify-start! px-3!">
              {switchTo.label}
            </ButtonLink>
          )}
          <ThemeToggle label className="w-full" />
          <ButtonLink href="/nowe-haslo" variant="quiet" size="sm" className="justify-start! px-3!">
            Zmień hasło
          </ButtonLink>
          <form action={signOut}>
            <Button type="submit" variant="quiet" size="sm" className="w-full justify-start! px-3!">
              Wyloguj
            </Button>
          </form>
        </div>
      </aside>
      <main
        className={cx(
          "w-full min-w-0 px-5 pt-8 pb-28 sm:px-8",
          wide ? "lg:px-10 lg:py-8" : "max-w-6xl lg:px-12 lg:py-12",
        )}
      >
        {children}
        <ButtonLink href="/nowe-haslo" variant="quiet" size="sm" className="mt-10 -ml-4 lg:hidden">
          Zmień hasło
        </ButtonLink>
      </main>
    </div>
  );
}
