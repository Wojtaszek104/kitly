import type { KitData } from "./kit-card";

export const SAMPLE_KIT: KitData = {
  name: "Ola Nowak",
  handle: "ola.gotuje",
  place: "Rzeszów",
  bio: "Gotuję szybko i tanio. Pokazuję też miejsca, w których warto zjeść na Podkarpaciu.",
  categories: ["Kulinaria", "Lokalne miejsca"],
  avatarUrl: "",
  accounts: [
    {
      label: "Instagram",
      stats: [
        ["Obserwujący", "8,4 tys."],
        ["Wyświetlenia", "6,2 tys."],
        ["Reakcje", "4,8%"],
      ],
    },
  ],
  offers: [
    { id: "1", title: "Rolka na Instagramie", price: "od 350 zł" },
    { id: "2", title: "Rolka i 3 stories", price: "od 500 zł" },
    { id: "3", title: "Wideo do reklam", price: "250 zł" },
  ],
  portfolio: [
    { id: "1", image: null, title: "Piekarnia" },
    { id: "2", image: null, title: "Kawiarnia" },
    { id: "3", image: null, title: "Sklep eko" },
  ],
};
