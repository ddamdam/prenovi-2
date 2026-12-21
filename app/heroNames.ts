export const heroNames = {
  "1": "Cena",
  "2": "Ogród",
  "3": "Wyszukiwarka",
  "4": "Konfigurator",
  "5": "Typ domu",
  oryginal: "Oryginał",
};
export type HeroId = keyof typeof heroNames;
export const heroIds = Object.keys(heroNames) as HeroId[];
