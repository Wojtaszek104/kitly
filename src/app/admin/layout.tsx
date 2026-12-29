import type { Metadata } from "next";

export const instant = false;
export const metadata: Metadata = { title: "Administracja – briefkit", robots: { index: false } };

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return children;
}
