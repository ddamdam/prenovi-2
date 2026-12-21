import type { House } from "./data";
import { silverBrick } from "./elevations";

export const extraTitles = [
  "Garaż",
  "Klimatyzacja",
  "Zmiana układu ścian działowych",
  "Zmiany w instalacji elektrycznej",
  "Pompa ciepła z podłogówką",
];
const joinery = [
  ["Grafit", "#373c3e"],
  ["Dąb", "#996c45"],
  ["Biel", "#faf9f2"],
] as const;
export const groups = {
  roof: {
    id: "roof",
    title: "Kolor pokrycia",
    values: [
      ["Grafit", "#676b6c"],
      ["Cegła", "#b6563c"],
      ["Brąz", "#714f40"],
    ],
  },
  plaster: {
    id: "plaster",
    title: "Kolor tynku",
    values: [
      ["Biel", "#fcfaf4"],
      ["Piasek", "#e6ceab"],
      ["Szary", "#b6b5b1"],
    ],
  },
  cladding: {
    id: "cladding",
    title: "Wykończenie wejścia",
    values: [
      ["Tynk", "stucco"],
      ["HPL · dąb", "wood"],
      ["Klinkier", "brick"],
    ],
  },
  frames: {
    id: "frames",
    title: "Kolor okien",
    values: joinery,
  },
  entry: { id: "entry", title: "Kolor drzwi wejściowych", values: joinery },
  gutter: {
    id: "gutter",
    title: "Orynnowanie",
    values: [
      ["Grafit", "#42464a"],
      ["Srebro", "#adb2b4"],
      ["Brąz", "#79543b"],
    ],
  },
  profile: {
    id: "profile",
    title: "Wzór pokrycia",
    values: [
      ["Dachówka", "tile"],
      ["Blacha na rąbek", "seam"],
    ],
  },
  deck: {
    id: "deck",
    title: "Taras",
    values: [
      ["Modrzew", "#c79763"],
      ["Orzech", "#805637"],
      ["Bez tarasu", "none"],
    ],
  },
} as const;
export const initialFinish = (house: House) => ({
  entry: 0,
  gutter: 0,
  profile: [
    "prenovi-130",
    "prenovi-156",
    "master-120",
    "prenovi-113",
    "prenovi-166",
    "master-160k",
  ].includes(house.slug)
    ? 1
    : 0,
  cladding: [
    "master-120",
    "master-160k",
    "prenovi-160",
    "prenovi-113",
    "prenovi-156",
  ].includes(house.slug)
    ? 1
    : 0,
  roof: 0,
  plaster: 0,
  frames: 0,
  deck: 0,
});
export const changedFrames = "Zmiana rodzaju stolarki";
export function addonNames(house: House) {
  const starter = house.name.startsWith("STARTER");
  return [
    ...extraTitles.slice(0, starter ? 5 : 4),
    ...(starter ? [changedFrames] : []),
  ];
}
export const keys = [
  "plaster",
  "cladding",
  "roof",
  "profile",
  "gutter",
  "frames",
  "entry",
  "deck",
] as const;

export function decode(house: House, code: string | null) {
  if (!code || !/^v1(?:\.\d{1,2}){12}$/.test(code)) return;
  const values = code.split(".").slice(1).map(Number);
  const next = initialFinish(house);
  for (const [i, k] of keys.entries()) {
    const index = values[i];
    if (
      index >= groups[k].values.length &&
      !(
        k === "cladding" &&
        house.slug === "prenovi-113" &&
        index === silverBrick
      )
    )
      return;
    next[k] = index;
  }
  const [roof, deck, plan, bits] = values.slice(keys.length);
  if (
    roof > 1 ||
    deck > 1 ||
    plan > house.variants.length ||
    bits >= 2 ** addonNames(house).length
  )
    return;

  return {
    choice: next,
    roof: !!roof,
    deck: !!deck,
    layout: house.variants[plan - 1] || "",
    addons: addonNames(house).filter((_, i) => bits & (1 << i)),
  };
}
