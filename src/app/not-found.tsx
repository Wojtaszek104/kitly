import Link from "next/link";
export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-3 bg-[#F4F4F6] px-5 text-center text-[#15151A]">
      <h1 className="text-2xl font-bold">Nie ma takiej strony</h1>
      <p className="text-[#5E5E6B]">Profil nie istnieje albo twórca go ukrył.</p>
      <Link href="/login" className="font-semibold text-[#4F46E5]">
        Zrób swój media kit
      </Link>
    </main>
  );
}
