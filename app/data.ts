import homes from "./homes.json";
export type House = (typeof homes)[number];
export function priceInZloty(house: House) {
  return Number(house.price.replace(/\s/g, ""));
}
export const houses: House[] = [
  {
    slug: "prenovi-87",
    bedrooms: "3",
    usable: "",
    levels: 1,
    plans: [[5, 6]],
    variants: [],
    name: "STARTER 87",
    price: "480 000",
    area: "87,02",
    plot: "20,5 × 16,7",
    foot: "107,06",
    roof: "30°",
    type: "Parterowy",
    bath: "1 + WC",
    description:
      "Trzy sypialnie w zacisznej części domu i otwarta strefa dzienna z widokiem na ogród. Wszystko na jednym poziomie.",
    pics: [
      "prenovi-87-0",
      "large-1",
      "prenovi-87x-1",
      "prenovi-87-1",
      "prenovi-87-2",
      "prenovi-87-3",
      "prenovi-87-4",
    ],
    floors: [
      [
        "Hol 2,50",
        "Łazienka 5,56",
        "Sypialnia 1 11,86",
        "Sypialnia 2 9,10",
        "Sypialnia 3 8,29",
        "Salon z jadalnią 32,30",
        "Kuchnia 8,07",
        "Pomieszczenie gospodarcze 2,82",
        "WC 1,88",
        "Korytarz 4,64",
      ],
    ],
  },
  {
    slug: "prenovi-113",
    bedrooms: "3",
    usable: "108,19",
    levels: 2,
    plans: [
      [5, 6],
      [9, 10],
    ],
    variants: [],
    name: "MASTER 113",
    price: "649 000",
    area: "115,58",
    plot: "13,5 × 18",
    foot: "73,83",
    roof: "42°",
    type: "Piętrowy",
    bath: "2",
    description:
      "Gabinet na parterze i trzy sypialnie na piętrze. Dom na wąską działkę z dużymi przeszkleniami od strony ogrodu.",
    pics: [
      "large-0",
      "large-2",
      "prenovi-113-0",
      "prenovi-113-7",
      "prenovi-113-8",
      "prenovi-113x-6",
      "prenovi-113-1",
      "prenovi-113-2",
      "prenovi-113-3",
      "prenovi-113-4",
    ],
    floors: [
      [
        "Hol 5,87",
        "Łazienka 3,13",
        "Pomieszczenie gospodarcze 2,67",
        "Gabinet 8,58",
        "Kuchnia 8,04",
        "Salon z jadalnią 29,70",
        "Schody 4,86",
      ],
      [
        "Hol 4,34",
        "Łazienka 5,93",
        "Sypialnia 1 17,30",
        "Sypialnia 2 13,58",
        "Sypialnia 3 11,58",
      ],
    ],
  },
  ...homes,
].sort((a, b) => priceInZloty(a) - priceInZloty(b));
export const lowestPrice = priceInZloty(houses[0]);
export const featured = houses.filter((h) =>
  ["prenovi-87", "prenovi-113"].includes(h.slug),
);
export function specs(h: House) {
  return [
    ["Powierzchnia pomieszczeń", h.area + " m²"],
    ["Wymiary działki od", h.plot + " m"],
    ["Powierzchnia zabudowy", h.foot + " m²"],
    ["Kondygnacje", String(h.levels)],
    ["Sypialnie", h.bedrooms],
    ["Łazienki", h.bath],
    [
      "Gabinet",
      h.floors.some((f) => f.some((r) => r.toLowerCase().includes("gabinet")))
        ? "Tak"
        : "Nie",
    ],
    ["Dach", h.roof],
  ];
}
export const nav = [
  {
    title: "Domy",
    links: [
      ["Zobacz wszystkie", "projekty"],
      ["Kolekcja STARTER", "prenovi-starter"],
      ["Kolekcja MASTER", "prenovi-master"],
      ["Konfigurator 2D i 360°", "konfigurator"],
      ["Porównaj domy", "porownanie"],
      ["Pobierz katalog", "katalog-prenovi"],
    ],
  },
  {
    title: "Jak budujemy",
    links: [
      ["Technologia", "technologia"],
      ["Etapy budowy", "etapy"],
      ["Wykończenie pod klucz", "pod-klucz"],
      ["Finansowanie", "finansowanie"],
      ["Zakup działki", "zakup-dzialki"],
    ],
  },
  {
    title: "O Prenovi",
    links: [
      ["O firmie", "o-nas"],
      ["Realizacje", "realizacje"],
      ["Blog", "blog"],
      ["Kontakt", "kontakt"],
    ],
  },
];
export const steps = [
  [
    "Przygotowanie działki",
    "Ustalamy położenie domu i warunki dojazdu. Przed rozpoczęciem budowy przygotowujesz teren dla ekipy i dźwigu.",
    "etapy-1",
  ],
  [
    "Fundamenty",
    "Wykonujemy roboty ziemne i płytę fundamentową z przepustami pod instalacje.",
    "etapy-2",
  ],
  [
    "Montaż konstrukcji",
    "Na działkę przyjeżdżają gotowe elementy z Adamowic. Ekipa montuje ściany, stropy i konstrukcję dachu.",
    "etapy-3",
  ],
  [
    "Stan deweloperski",
    "Montujemy stolarkę, wykonujemy instalacje, posadzki i elewację. Podczas odbioru wspólnie sprawdzamy wykonane prace.",
    "etapy-4",
  ],
];
export const faq = [
  [
    "Od kiedy liczymy 4 miesiące?",
    "To orientacyjny czas realizacji od wejścia ekipy na przygotowaną działkę. Wcześniej trzeba zaplanować projekt, formalności oraz przygotowanie terenu.",
  ],
  [
    "Co obejmuje cena domu?",
    "Cena brutto obejmuje projekt do adaptacji i budowę do stanu deweloperskiego, w tym fundamenty, konstrukcję, dach, stolarkę, instalacje wewnętrzne i wylewki. Szczegóły znajdziesz w standardzie wykonania każdego modelu.",
  ],
  [
    "Czy muszę mieć działkę?",
    "Możesz zacząć od wyboru domu. Razem z partnerem RESTART pomagamy też w poszukiwaniu działki. Jeśli masz już grunt, możemy bezpłatnie sprawdzić, czy zmieści się na nim wybrany model.",
  ],
  [
    "Gdzie mogę zobaczyć gotowy dom?",
    "Dom pokazowy znajduje się przy ul. Innej 2 w Warszawie. Zadzwoń pod numer +48 795 700 707, aby umówić wizytę.",
  ],
  [
    "Czy oferujecie wykończenie pod klucz?",
    "Tak. Poza zakresem deweloperskim możesz wybrać dodatkowo płatne wykończenie wnętrz z naszymi partnerami.",
  ],
];

export function configPath(h: House) {
  return "konfigurator/" + h.slug;
}
