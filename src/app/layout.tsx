import type { Metadata, Viewport } from "next";
import "@fontsource-variable/bricolage-grotesque/index.css";
import "@fontsource-variable/onest/index.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "kitly – media kit i oferta dla twórców",
  description: "Policz stawkę za współpracę i wyślij marce jeden link: statystyki, oferta z cenami i portfolio.",
};

export const viewport: Viewport = { themeColor: "#f7f5fe" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pl" className="h-full antialiased">
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
