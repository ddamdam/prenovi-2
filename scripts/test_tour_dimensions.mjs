// node --experimental-strip-types scripts/test_tour_dimensions.mjs
// Check the annotated spans of master-120-5.webp, not furniture dimensions.
import assert from "node:assert/strict";
import {
  rooms,
  roomCenters,
  canStand,
  pickRoom,
  partitions,
  passages,
  unit,
} from "../app/tour/plan.ts";

const checks = [];
function dimension(room, axis, px, cm) {
  const actual = (px * 100) / unit;
  const difference = actual - cm;
  checks.push([room, axis, cm, actual.toFixed(2), difference.toFixed(2)]);
  assert.ok(
    Math.abs(difference) < 1,
    room + " " + axis + " differs by " + difference + " cm",
  );
}

// Widths and depths in cm, in the order of the walking camera locations.
const spans = [
  [654, 456],
  [342.5, 332],
  [405, 380],
  [325, null],
  [287, 334],
  [275, 334],
  [null, 132],
  [232, 320],
  [185.5, null],
  [null, 120],
  [102, null],
  [250, 176],
];
assert.equal(rooms.length, spans.length);
rooms.forEach(([name, x, z, , , [left, top, right, bottom]], i) => {
  const center = roomCenters[i];
  assert.equal(center.x - left, right - center.x, name);
  assert.equal(center.z - top, bottom - center.z, name);
  assert.equal(pickRoom(center.x, center.z), i, name);
  assert.equal(pickRoom(x, z), i, name);
  assert.ok(canStand(x, z), name);
  const [width, depth] = spans[i];
  if (width) dimension(name, "szer.", right - left, width);
  if (depth) dimension(name, "gł.", bottom - top, depth);
});
// The L-shaped second bedroom extends into a wardrobe alcove.
const divider = partitions.find(([x]) => x === 331.5);
dimension(
  rooms[3][0],
  "wnęka",
  divider[1] - divider[3] / 2 - rooms[3][5][1],
  406,
);
assert.equal(divider[1] + divider[3] / 2, rooms[2][5][1]);
for (const [a, b, x, z] of passages) {
  assert.ok(canStand(x, z), rooms[a][0] + " → " + rooms[b][0]);
}
console.table(checks);
