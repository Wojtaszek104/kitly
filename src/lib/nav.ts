/** Zakładki paneli. Same dane, żeby układ serwerowy mógł je przekazać do nawigacji w przeglądarce. */
export type NavItem = {
  href: string;
  label: string;
  icon: "chart" | "user" | "handshake" | "message" | "layout" | "building" | "users" | "team" | "calculator";
  badge?: number;
};

export const creatorNav = (base: string, badges: { invited?: number; unread?: number } = {}): NavItem[] => [
  { href: `${base}/statystyki`, label: "Statystyki", icon: "chart" },
  { href: `${base}/profil`, label: "Profil", icon: "user" },
  { href: `${base}/wspolprace`, label: "Współprace", icon: "handshake", badge: badges.invited },
  { href: `${base}/wiadomosci`, label: "Wiadomości", icon: "message", badge: badges.unread },
  { href: `${base}/szablony`, label: "Szablony", icon: "layout" },
];

export const companyNav = (base: string): NavItem[] => [
  { href: `${base}/wspolprace`, label: "Współprace", icon: "handshake" },
  { href: `${base}/firma`, label: "Dane firmy", icon: "building" },
];

export const adminNav = (isAdmin: boolean, badges: { quotes?: number } = {}): NavItem[] => [
  { href: "/admin/klienci", label: "Klienci", icon: "users" },
  { href: "/admin/wyceny", label: "Wyceny", icon: "calculator", badge: badges.quotes },
  ...(isAdmin
    ? ([
        { href: "/admin/statystyki", label: "Statystyki", icon: "chart" },
        { href: "/admin/zespol", label: "Zespół", icon: "team" },
      ] as NavItem[])
    : []),
];
