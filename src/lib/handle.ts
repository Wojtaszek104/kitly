import { z } from "zod";

// Musi się zgadzać z CHECK w bazie: ^[a-z0-9_.]{3,30}$
export const handleSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9_.]{3,30}$/, "Nick: 3–30 znaków, tylko małe litery, cyfry, kropka i podkreślnik.");

const RESERVED = new Set([
  "app",
  "login",
  "auth",
  "api",
  "kalkulator",
  "admin",
  "briefkit",
  "kitly",
  "premium",
  "ustawienia",
  "rejestracja",
  "regulamin",
  "prywatnosc",
  "agencje",
  "pomoc",
]);

export function isReserved(handle: string) {
  return RESERVED.has(handle);
}
