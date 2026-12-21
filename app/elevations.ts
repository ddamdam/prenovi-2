// Paths use the catalogue render at 800 units wide, centred on y=225.
// The framing rectangle keeps the eaves and ground in view under the controls.
export type View = "front" | "garden" | "side" | "angle";
export const silverBrick = 3;
export const master113Preset = {
  cladding: silverBrick,
  plaster: 0,
  frames: 1,
  entry: 1,
  roof: 0,
  gutter: 0,
  profile: 1,
};
type Opening = [left: number, top: number, right: number, bottom: number];
export type Elevation = {
  height: number;
  center?: number;
  frame: [centerY: number, safeWidth: number, safeHeight: number];
  wall: string;
  windows: Opening[];
  roof: string;
  gutter: string;
  profile?: number;
  panels?: string;
  originalWood?: boolean;
  door?: string;
  deck?: string;
  paving?: boolean;
  stone?: boolean;
  trim?: boolean;
};
type Pair = Record<"front" | "garden", Elevation> & {
  side?: Elevation;
  angle?: Elevation;
};

const villaFront: Elevation = {
  height: 600,
  frame: [249, 590, 500],
  wall: "M162 118H533V394H477V286H162Z M581 118H628V394H581Z",
  windows: [
    [225, 151, 257, 242],
    [314, 151, 346, 242],
    [389, 151, 421, 242],
    [534, 151, 580, 243],
    [534, 300, 580, 394],
    [210, 300, 257, 387],
  ],
  panels: "M168 300H210V394H168Z M257 300H405V394H257Z",
  originalWood: true,
  door: "M405 304H469V393H405Z",
  roof: "M162 115H628V119H162Z",
  trim: true,
  gutter: "M624 119H628V394H624Z",
};
const villaGarden: Elevation = {
  height: 600,
  frame: [258, 620, 515],
  wall: "M160 111H669V410H516V298H205V410H160Z",
  windows: [
    [243, 147, 329, 246],
    [360, 147, 447, 246],
    [516, 147, 616, 246],
    [205, 300, 248, 405],
    [399, 300, 515, 408],
  ],
  originalWood: true,
  panels: "M329 147H360V246H329Z M447 147H516V246H447Z",
  roof: "M158 106H671V112H158Z",
  trim: true,
  gutter: "M665 112H669V396H665Z",
  deck: "M187 411H670L729 435V458H148V433Z",
};
const hip = "M65 212L320 166H478L735 212Z";
export function previewRatio(slug: string) {
  const views = elevations[slug];
  return views && Math.max(views.front.frame[2], views.garden.frame[2]) > 450
    ? "4 / 3"
    : "1.84";
}

export const elevations: Record<string, Pair> = {
  "prenovi-102": {
    front: {
      height: 600,
      center: 325,
      frame: [325, 709, 382],
      wall: "M84 344H703V442H84Z",
      windows: [
        [126, 351, 218, 429],
        [589, 351, 681, 393],
      ],
      roof: "M72 331L99 229H689L712 331Z",
      profile: 0,
      gutter: "M72 332H711V338H104V427H100V338H72Z",
      panels: "M329 344H432V442H405V351H359V442H329Z",
      door: "M359 351H405V441H359Z",
    },
    garden: {
      height: 600,
      center: 260,
      frame: [264, 600, 490],
      wall: "M153 281L388 144L624 282V403H153Z",
      windows: [[402, 289, 569, 403]],
      roof: "M141 264L388 118L635 263V282L388 143L141 280Z",
      trim: true,
      gutter: "M621 280H625V401H621Z",
      deck: "M216 404H683L729 434H206Z",
    },
  },
  "prenovi-113": {
    angle: {
      height: 600,
      frame: [205, 730, 655],
      wall: "",
      windows: [],
      roof: "",
      gutter: "",
      trim: true,
    },
    front: {
      height: 600,
      frame: [225, 497, 600],
      wall: "M253 162L383 46L511 162V283H300V254H253Z M301 306H531V400H301Z",
      windows: [
        [253, 162, 299, 254],
        [389, 162, 435, 254],
        [253, 311, 300, 398],
      ],
      roof: "M218 165L383 18L546 165L543 169L383 22L222 169Z",
      trim: true,
      gutter: "M543 170H547V281H543Z",
      panels:
        "M255 162L300 122V162Z M389 52L435 94V162H389Z M254 255H299V309H254Z",
      originalWood: true,
      door: "M389 310H399V398H389Z M407 310H435V398H407Z",
    },
    garden: {
      height: 600,
      frame: [225, 505, 600],
      wall: "M247 176L372 63L498 177V401H468V264H247Z",
      windows: [
        [268, 177, 299, 265],
        [320, 177, 362, 265],
        [425, 177, 467, 265],
        [247, 308, 347, 357],
        [405, 308, 466, 386],
      ],
      roof: "M213 180L372 35L532 180L530 183L372 39L215 183Z",
      trim: true,
      gutter: "M529 184H533V357H529Z",
      panels:
        "M268 156L299 128V176H268Z M320 110L362 71V176H320Z M425 112L467 149V176H425Z M247 265H467V307H247Z",
      originalWood: true,
      deck: "M119 401H432V413H118Z M491 402H628V417H491Z",
      stone: true,
    },
    side: {
      height: 800,
      frame: [211, 548, 577],
      wall: "M189 175H603V394H189Z",
      windows: [],
      roof: "M188 164L199 37H587L604 164Z",
      profile: 1,
      gutter: "M188 165H604V171H225V355H220V171H188Z",
    },
  },
  "prenovi-130": {
    front: {
      height: 450,
      frame: [226, 716, 360],
      wall: "M101 227H685V330H101Z",
      windows: [
        [204, 240, 250, 297],
        [446, 242, 489, 308],
        [603, 242, 646, 307],
      ],
      roof: hip,
      profile: 1,
      gutter: "M64 213H736V221H64Z M98 231H101V331H98Z",
      // Exclude the whole outer frame. The brick source has a white jamb.
      panels: "M331 229H418V330H390.5V251.3H349.5V330H331Z",
      door: "M349.5 251.3H390.5V330H349.5Z",
    },
    garden: {
      height: 450,
      frame: [226, 716, 360],
      wall: "M101 227H683V330H101Z",
      windows: [
        [161, 240, 206, 308],
        [287, 240, 355, 301],
        [520, 242, 650, 319],
      ],
      roof: hip + " M405 166H410V176H405Z",
      profile: 1,
      gutter: "M64 213H735V221H64Z M98 232H101V330H98Z",
      deck: "M282 331H800V383H249L255 345Z",
      paving: true,
    },
  },
  "prenovi-156": {
    front: {
      height: 600,
      center: 285,
      frame: [287, 716, 350],
      wall: "M82 272H715V373H82Z",
      windows: [
        [252, 289, 282, 353],
        [541, 289, 561, 371],
      ],
      roof: "M69 266L213 218H575L726 266Z",
      profile: 1,
      gutter: "M70 267H726V272H88V343H84V272H70Z M711 272H715V365H711Z",
      panels: "M282 289H321V370H282Z M373 289H432V370H373Z",
      originalWood: true,
      door: "M322 289H372V370H322Z",
    },
    garden: {
      height: 600,
      center: 245,
      frame: [244, 708, 400],
      wall: "M92 227H350V321H92Z M350 215H730V360H350Z",
      windows: [
        [317, 245, 345, 306],
        [382, 237, 540, 358],
      ],
      roof: "M76 219L245 162H449L527 137L749 205H330V219Z",
      profile: 1,
      gutter:
        "M76 219H330V224H102V319H98V224H76Z M330 206H749V211H725V363H720V211H330Z",
      deck: "M345 360H562L585 401H309Z",
    },
  },
  "prenovi-160": { front: villaFront, garden: villaGarden },
  "master-160k": {
    front: {
      ...villaFront,
      frame: [225, 590, 600],
      wall: villaFront.wall.replaceAll("118", "136"),
      roof: "M138 119L366 41H426L653 119Z",
      trim: false,
      profile: 1,
      gutter: "M137 119H654V128H137Z",
    },
    garden: {
      ...villaGarden,
      frame: [225, 626, 600],
      wall: villaGarden.wall.replace("111", "130"),
      roof: "M132 111L379 28H446L696 111Z",
      trim: false,
      profile: 1,
      gutter: "M131 111H697V120H131Z",
    },
  },

  "prenovi-166": {
    front: {
      height: 600,
      frame: [224, 492, 558],
      wall: "M225 202L386 61L546 203V401H444V306H220V276H225Z",
      windows: [
        [305, 193, 348, 275],
        [386, 193, 442, 275],
        [262, 320, 304, 392],
      ],
      roof: "M224 201L386 57L548 201L546 205L386 61L225 205Z",
      trim: true,
      gutter: "M546 203H550V395H546Z",
      panels:
        "M225 307H442V317H386V402H304V317H261V402H225Z M305 172L348 134V193H305Z M386 99L442 152V193H386Z",
      door: "M386 317H442V402H386Z",
    },
    garden: {
      height: 600,
      frame: [224, 495, 570],
      wall: "M230 201L396 53L562 201V393H531V275H262V393H230Z",
      windows: [
        [308, 191, 356, 276],
        [396, 191, 444, 276],
        [455, 191, 487, 276],
        [438, 307, 518, 367],
      ],
      roof: "M228 200L396 50L564 200L561 203L396 54L230 204Z",
      trim: true,
      panels:
        "M308 175L356 130V191H308Z M396 95L444 139V191H396Z M455 147L487 176V191H455Z M262 307H274V394H262Z M518 307H530V394H518Z",
      gutter: "M561 202H565V388H561Z",
      deck: "M268 399H525V424H268Z",
    },
    side: {
      height: 800,
      frame: [223, 565, 516],
      wall: "M135 208H610V266H628V293H467V382H135Z",
      windows: [
        [291, 294, 323, 378],
        [333, 294, 366, 372],
      ],
      roof: "M134 199L152 76H598L610 199Z M294 147H327V176H292Z M334 147H368V176H333Z",
      profile: 1,
      gutter: "M134 200H610V206H162V379H158V206H134Z",
    },
  },
  "prenovi-180": {
    front: {
      height: 600,
      frame: [201, 674, 521],
      wall: "M143 118H648V350H143Z",
      windows: [
        [182, 139, 277, 215],
        [439, 140, 470, 216],
        [502, 140, 533, 216],
        [566, 140, 596, 216],
        [214, 254, 245, 304],
        [502, 254, 596, 314],
      ],
      roof: "M107 105L298 57H497L689 105Z",
      profile: 0,
      gutter: "M105 106H689V112H142V350H138V112H105Z M647 113H651V347H647Z",
      panels: "M277 254H380V350H361V261H298V350H277Z",
      door: "M298 261H361V350H298Z",
    },
    garden: {
      height: 600,
      center: 250,
      frame: [245, 694, 538],
      wall: "M114 124H437V342H408V274H144V342H114Z M441 131H662V342H441Z",
      windows: [
        [192, 148, 247, 232],
        [302, 148, 407, 232],
        [144, 274, 408, 336],
        [548, 276, 624, 340],
      ],
      roof: "M75 110L286 62L326 72H502L700 118H473V110Z",
      profile: 0,
      gutter:
        "M73 111H473V117H73Z M473 119H701V124H473Z M470 119H474V134L441 148V332H437V146L470 132Z",
      deck: "M110 449L216 399H451L471 449Z M193 433H425V404H248Z",
      paving: true,
    },
  },
};
