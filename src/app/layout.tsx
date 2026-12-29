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
    <html lang="pl" data-theme="light" className="h-full antialiased" suppressHydrationWarning>
      <body className="flex min-h-full flex-col">
        <ThemeKeeper />
        {children}
      </body>
    </html>
  );
}
