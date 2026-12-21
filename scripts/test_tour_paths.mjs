// Run with node --experimental-strip-types scripts/test_tour_paths.mjs
import assert from "node:assert/strict";
import { rooms, canStand, roomAt, exits } from "../app/tour/plan.ts";
const reachable = new Set([0]);
for (const i of reachable) {
  for (const { to, x, z } of exits(i)) {
    assert(canStand(x, z), "Blocked passage to " + rooms[to][0]);
    reachable.add(to);
  }
}
assert.equal(reachable.size, rooms.length);
const grid = 5;
const key = (x, z) => Math.round(x / grid) + Math.round(z / grid) * 500;
const seen = new Set();
const queue = [[rooms[0][1], rooms[0][2]]];
for (const [x, z] of queue) {
  if (seen.has(key(x, z)) || !canStand(x, z)) continue;
  seen.add(key(x, z));
  for (const [a, b] of [
    [grid, 0],
    [-grid, 0],
    [0, grid],
    [0, -grid],
  ]) {
    queue.push([x + a, z + b]);
  }
}
rooms.forEach(([name, x, z], i) => {
  assert(canStand(x, z), name + " blocked");
  assert.equal(roomAt(x, z), i, name);
  assert(seen.has(key(x, z)), name + " inaccessible");
  console.log("OK", name);
});
