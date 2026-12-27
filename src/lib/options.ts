export const REGIONS = [
  "dolnośląskie",
  "kujawsko-pomorskie",
  "lubelskie",
  "lubuskie",
  "łódzkie",
  "małopolskie",
  "mazowieckie",
  "opolskie",
  "podkarpackie",
  "podlaskie",
  "pomorskie",
  "śląskie",
  "świętokrzyskie",
  "warmińsko-mazurskie",
  "wielkopolskie",
  "zachodniopomorskie",
] as const;

export const CATEGORIES = [
  "Kulinaria",
  "Lifestyle",
  "Moda",
  "Uroda",
  "Fitness i sport",
  "Podróże",
  "Rodzicielstwo",
  "Dom i wnętrza",
  "Technologia",
  "Gry",
  "Motoryzacja",
  "Zwierzęta",
  "Edukacja",
  "Finanse",
  "Muzyka",
  "Humor",
  "Zdrowie",
  "Lokalne miejsca",
] as const;

export const AGE_RANGES = ["13-17", "18-24", "25-34", "35-44", "45-54", "55+"] as const;

export const PLATFORMS = [
  { id: "instagram", label: "Instagram" },
  { id: "tiktok", label: "TikTok" },
  { id: "youtube", label: "YouTube" },
] as const;

export type PlatformId = (typeof PLATFORMS)[number]["id"];

export const MAX_CATEGORIES = 3;

export const MAX_OFFERS = 5;
export const PORTFOLIO_LIMIT = { free: 6, premium: 50 } as const;
