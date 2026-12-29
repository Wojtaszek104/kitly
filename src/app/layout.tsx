import type { Metadata, Viewport } from "next";
import "@fontsource-variable/red-hat-display/index.css";
import { ThemeKeeper } from "@/components/theme/theme-keeper";
import "./globals.css";

export const metadata: Metadata = {
  title: "briefkit – media kit i oferta dla twórców",
  description: "Policz stawkę za współpracę i wyślij marce jeden link: statystyki, oferta z cenami i portfolio.",
};

export const viewport: Viewport = { themeColor: "#f7f5fe" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="pl"
      data-scroll-behavior="smooth"
      data-theme="light"
      className="h-full antialiased"
      suppressHydrationWarning
    >
      <body className="flex min-h-full flex-col">
        <ThemeKeeper />
        {/* VERCEL_ENV ustawia serwer: "production" dla main, "preview" dla dev i innych gałęzi. */}
        {process.env.VERCEL_ENV === "preview" && (
          <p className="bg-tag px-5 py-1 text-center text-sm font-bold text-on-tag">Wersja testowa</p>
        )}
        {children}
      </body>
    </html>
  );
}
