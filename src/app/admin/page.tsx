import { redirect } from "next/navigation";
import { requireStaff } from "@/lib/session";

export const instant = false;

export default async function AdminHome() {
  await requireStaff();
  redirect("/admin/klienci");
}
