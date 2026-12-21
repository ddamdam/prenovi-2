// Coordinates refer to the 2253 × 1430 px drawing master-120-5.webp.
export const unit = 121.26;
// The section image is cropped to the cut edges at 2.8 m. Match those
// visible wall outlines for the room centres and the pointer hit test.
export const planWidth = 2013;
export const planDepth = 1053;
// In the utility room, frame the appliances from a lower viewpoint.
export const eyeHeight = (room: number) =>
  room === 11 ? 1.32 : room === 10 ? 1.46 : 1.565;
export const X = (x: number) => (x - 1162) / unit;
export const Z = (z: number) => (z - 806) / unit;
export type Rect = [number, number, number, number];
type Room = [string, number, number, number, number, Rect];
export const rooms: Room[] = [
  ["Salon", 1581, 708, 1960, 717, [1319.5, 334, 2112, 887]],
  ["Kuchnia", 1842, 1078, 2020, 1175, [1697, 887, 2112, 1289]],
  ["Sypialnia 1", 530, 1060, 299, 1130, [199, 829, 690, 1289]],
  ["Sypialnia 2", 504, 649, 366, 374, [199, 322, 593, 727]],
  ["Sypialnia 3", 790, 644, 762, 328, [607, 322, 955, 727]],
  ["Sypialnia 4", 1152, 649, 1128, 330, [969, 322, 1303, 727]],
  ["Łazienka 1", 1131, 921, 1128, 1040, [999, 901, 1303, 1062]],
  ["Łazienka 2", 844, 1085, 725, 1019, [704, 901, 985, 1289]],
  ["Hol", 1401, 1092, 1440, 480, [1320, 891, 1545, 1289]],
  ["Korytarz", 913, 813, 521, 810, [471, 741, 1310, 887]],
  ["Spiżarnia", 1620, 1100, 1622, 911, [1559, 901, 1683, 1289]],
  ["Pom. gospodarcze", 1247, 1143, 1069, 1196, [999, 1076, 1302, 1289]],
];
// Capture points are often near a door to give a wider view of the room.
// Only the wall bounds determine the markers in both overhead views.
export const roomCenters = rooms.map(([, , , , , [l, t, r, b]]) => ({
  x: (l + r) / 2,
  z: (t + b) / 2,
}));
export const roomHashes = rooms.map(
  ([name]) =>
    "#spacer/" +
    (name === "Pom. gospodarcze"
      ? "pralnia"
      : name
          .toLowerCase()
          .replaceAll("ł", "l")
          .replaceAll("ż", "z")
          .replaceAll(" ", "-")),
);
// Each passage is shared by the two rooms on its sides. Coordinates in plan pixels.
export const passages = [
  [0, 1, 1830, 894],
  [0, 8, 1402, 891],
  [0, 9, 1311, 814],
  [8, 11, 1311, 1142],
  [1, 10, 1690, 1131],
  [9, 2, 541, 894],
  [9, 3, 532, 734],
  [9, 4, 815, 734],
  [9, 5, 1169, 734],
  [9, 6, 1126, 894],
  [9, 7, 818, 894],
];
function adjoining(room: number) {
  return passages
    .filter(([a, b]) => a === room || b === room)
    .map(([a, b, x, z]) => ({ to: a === room ? b : a, x, z }));
}

// From these camera positions the far door is visible through the near one.
// The far opening is a fallback when a wall obscures the room centre.
const sightlines = [
  // from either end, via the middle room
  [2, 9, 3],
  [4, 9, 7],
  [5, 9, 6],
  [8, 0, 9],
] as const;
export function exits(room: number) {
  const doors = adjoining(room);
  // From the living room the kitchen is open. Mark the visible end of
  // the counter, which stays in view even in a narrow portrait crop.
  if (room === 0) {
    const kitchen = doors.find((door) => door.to === 1);
    if (kitchen) Object.assign(kitchen, { x: 1888, z: 819 });
  }
  for (const [a, via, b] of sightlines) {
    if (room !== a && room !== b) continue;
    const far = adjoining(via).find(({ to }) => to === (room === a ? b : a));
    if (far) doors.push(far);
  }
  // The camera is only 22 cm from the bathroom threshold. Use the actual
  // walking surface in the corridor for its marker, not the nearby jamb.
  if (room === 6) {
    const hall = doors.find((door) => door.to === 9);
    if (hall) Object.assign(hall, { x: 1150, z: 810 });
  }
  // The left jamb of the living area is visible from the small bathroom.
  if (room === 6) doors.push({ to: 0, x: 1311, z: 759 });
  return doors;
}
// Center x, z, width and depth. Gaps are clear door openings.
export const partitions: Rect[] = [
  [1311, 531.5, 17, 419],
  [1311, 987, 17, 200],
  [1311, 1243, 17, 92],
  [600, 528, 14, 412],
  [962, 528, 14, 412],
  [464, 814, 14, 160],
  [331.5, 821.5, 265, 15],
  [697, 1091.5, 14, 395],
  [992, 1091.5, 14, 395],
  [1151.5, 1069, 319, 14],
  [1552, 1091.5, 14, 395],
  [1690, 985.5, 14, 183],
  [1690, 1237.5, 14, 103],
  ...row(734, [
    [199, 478],
    [586, 761],
    [870, 1115],
    [1224, 1311],
  ]),
  ...row(894, [
    [464, 487],
    [596, 764],
    [873, 1072],
    [1181, 1311],
    [1472, 1770],
  ]),
];
function row(z: number, spans: number[][]): Rect[] {
  return spans.map(([a, b]) => [(a + b) / 2, z, b - a, 14]);
}

// Walking thresholds and visual targets are different points. Trace the
// bearing to the room centre through the walls, leaving space for the icon
// at the jamb. Keep both destinations distinct in shared corridor views.
export const tourTargets = rooms.map(([, x, z], from) =>
  exits(from).map((door) => {
    const { to } = door;
    if (to === 9 || (from === 0 && to === 1)) return door;
    const center = roomCenters[to];
    const dx = center.x - x;
    const dz = center.z - z;
    const steps = Math.ceil(Math.hypot(dx, dz) / 4);
    for (let i = 0; i <= steps; i++) {
      const u = x + (dx * i) / steps;
      const v = z + (dz * i) / steps;
      if (
        partitions.some(
          ([cx, cz, w, d]) =>
            Math.abs(u - cx) < w / 2 + 16 && Math.abs(v - cz) < d / 2 + 16,
        )
      )
        return door;
    }
    return { to, ...center };
  }),
);
export const obstacles: Rect[] = [
  ...partitions,
  [1621, 932, 123, 62],
  [1621, 1258, 123, 62],
  [1568, 1095, 17, 218],
  [2000, 858, 175, 48],
  [1707, 545, 103, 298],
  [1506, 525, 110, 111],
  [1942, 544, 188, 290],
  [1345, 530, 50, 369],
  [2076, 1085, 72, 405],
  [1890, 1253, 408, 72],
  [2007, 936, 210, 98],
  [1734, 973, 73, 145],
  [1509, 1096, 73, 386],
  [325, 1105, 240, 196],
  [654, 1096, 73, 386],
  [328, 777, 256, 72],
  [260, 859, 120, 60],
  [734, 1032, 60, 165],
  [943, 1005, 84, 53],
  [941, 1196, 86, 174],
  [758, 1234, 108, 108],
  [1252, 982, 98, 160],
  [1120, 1036, 74, 50],
  [1043, 963, 85, 54],
  [1042, 1182, 86, 213],
];
for (const [x, desk] of [
  [255, 554],
  [663, 919],
  [1025, 1266],
]) {
  obstacles.push([x, 451, 109, 238], [desk, 493, 72, 170]);
  if (x !== 255) obstacles.push([desk, 654, 72, 144]);
}
export function canStand(x: number, z: number) {
  const r = 15;
  return (
    x >= 199 + r &&
    x <= 2112 - r &&
    z >= 322 + r &&
    z <= 1289 - r &&
    !obstacles.some(
      ([cx, cz, w, d]) =>
        Math.abs(x - cx) < w / 2 + r && Math.abs(z - cz) < d / 2 + r,
    )
  );
}
export function roomAt(x: number, z: number) {
  return rooms.findIndex(
    ([, , , , , [a, b, c, d]]) => x >= a && x <= c && z >= b && z <= d,
  );
}
// In the plan, taps on a wall or a doorway belong to the closest room.
export function pickRoom(x: number, z: number) {
  // The fitted wardrobe extends past the line of the bedroom door.
  if (x >= 199 && x <= 457 && z >= 727 && z <= 814) return 3;
  let best = -1,
    distance = 25;
  rooms.forEach(([, , , , , [a, b, c, d]], i) => {
    const gap = Math.hypot(
      Math.max(a - x, 0, x - c),
      Math.max(b - z, 0, z - d),
    );
    if (gap < distance) {
      best = i;
      distance = gap;
    }
  });
  return best;
}
