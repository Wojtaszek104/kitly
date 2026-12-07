// Panel zawsze zależy od zalogowanego użytkownika (cookies), więc nie ma statycznej wersji.
// W Next.js 16 z cacheComponents trzeba to zadeklarować jawnie.
export const instant = false;

export default function AppLayout({ children }: LayoutProps<"/app">) {
  return children;
}
