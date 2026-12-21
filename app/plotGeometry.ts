import { houses } from "./data";
export type XY = [number, number];
export type Parcel = {
  id: string;
  town: string;
  region: string;
  no: string;
  rings: XY[][];
};
function area(ring: XY[]) {
  return Math.abs(
    ring
      .slice(1)
      .reduce((s, [x, y], i) => s + ring[i][0] * y - ring[i][1] * x, 0) / 2,
  );
}

// In a local, rotated metric frame, a rectangle is inside the parcel when
// its centre is inside and no boundary (including a hole) enters its interior.
function contained(rings: XY[][], x: number, y: number, w: number, h: number) {
  let inside = false;
  for (const ring of rings) {
    for (let i = 1; i < ring.length; i++) {
      const ax = ring[i - 1][0] - x,
        ay = ring[i - 1][1] - y,
        bx = ring[i][0] - x,
        by = ring[i][1] - y;
      if (ay > 0 !== by > 0 && ax - (ay * (bx - ax)) / (by - ay) > 0)
        inside = !inside;
      if (
        Math.min(ax, bx) >= w ||
        Math.max(ax, bx) <= -w ||
        Math.min(ay, by) >= h ||
        Math.max(ay, by) <= -h
      )
        continue;
      const dx = bx - ax,
        dy = by - ay;
      if (!dx || !dy) return false;
      const a = (-w - ax) / dx,
        b = (w - ax) / dx,
        c = (-h - ay) / dy,
        d = (h - ay) / dy;
      if (
        Math.max(0, Math.min(a, b), Math.min(c, d)) <
        Math.min(1, Math.max(a, b), Math.max(c, d))
      )
        return false;
    }
  }
  return inside;
}

// Leave uncertain clicks on or very near a boundary to the land registry.
export function insideParcel(parcel: Parcel, [x, y]: XY) {
  return contained(parcel.rings, x, y, 0.1, 0.1);
}

// Validate the full catalogue minimum rectangle, including its margins.
export function movePlotRect(parcel: Parcel, rect: XY[], [x, y]: XY, turn = 0) {
  const [a, b, , d] = rect;
  const angle = Math.atan2(b[1] - a[1], b[0] - a[0]) + turn;
  const cos = Math.cos(angle),
    sin = Math.sin(angle);
  const w = Math.hypot(b[0] - a[0], b[1] - a[1]) / 2;
  const h = Math.hypot(d[0] - a[0], d[1] - a[1]) / 2;
  const local = parcel.rings.map((ring) =>
    ring.map(([px, py]): XY => [
      (px - x) * cos + (py - y) * sin,
      (py - y) * cos - (px - x) * sin,
    ]),
  );
  if (!contained(local, 0, 0, w - 1e-6, h - 1e-6)) return null;
  return [
    [-w, -h],
    [w, -h],
    [w, h],
    [-w, h],
  ].map(([u, v]): XY => [x + u * cos - v * sin, y + u * sin + v * cos]);
}

export function analyze({ rings }: Parcel) {
  const [outer, ...holes] = rings;
  const metres = Math.round(
    area(outer) - holes.reduce((sum, h) => sum + area(h), 0),
  );
  const edges = outer
    .slice(1)
    .map(([x, y], i) => {
      const dx = x - outer[i][0],
        dy = y - outer[i][1];
      return { length: Math.hypot(dx, dy), angle: Math.atan2(dy, dx) };
    })
    .sort((a, b) => b.length - a.length);
  const angles: number[] = [];
  for (const { angle } of edges) {
    if (angles.every((a) => Math.abs(Math.sin(2 * (angle - a))) > 0.12))
      angles.push(angle);
    if (angles.length === 3) break;
  }
  const matches: { model: (typeof houses)[number]; rect: XY[] }[] = [];
  const complex = rings.reduce((n, r) => n + r.length, 0) > 600;
  if (!complex)
    for (const angle of angles) {
      const cos = Math.cos(angle),
        sin = Math.sin(angle);
      const local = rings.map((r) =>
        r.map(([x, y]): XY => [x * cos + y * sin, -x * sin + y * cos]),
      );
      const xs = local[0].map((p) => p[0]),
        ys = local[0].map((p) => p[1]);
      const left = Math.min(...xs),
        bottom = Math.min(...ys),
        width = Math.max(...xs) - left,
        depth = Math.max(...ys) - bottom;
      for (const model of houses) {
        if (matches.some((m) => m.model === model)) continue;
        const sizes = model.plot
          .split(" × ")
          .map((n) => Number(n.replace(",", ".")));
        search: for (const [w, h] of [sizes, [sizes[1], sizes[0]]]) {
          if (w > width || h > depth) continue;
          // Prefer central placements and then sample progressively closer to the edges.
          const grid = [
            0.5, 0.4, 0.6, 0.3, 0.7, 0.2, 0.8, 0.1, 0.9, 0.05, 0.95, 0, 1,
          ];
          for (const u of grid)
            for (const v of grid) {
              const x = left + w / 2 + (width - w) * u,
                y = bottom + h / 2 + (depth - h) * v;
              if (!contained(local, x, y, w / 2 - 1e-6, h / 2 - 1e-6)) continue;
              const rect = [
                [x - w / 2, y - h / 2],
                [x + w / 2, y - h / 2],
                [x + w / 2, y + h / 2],
                [x - w / 2, y + h / 2],
              ].map(([a, b]): XY => [a * cos - b * sin, a * sin + b * cos]);
              matches.push({ model, rect });
              break search;
            }
        }
      }
    }
  matches.sort((a, b) => houses.indexOf(a.model) - houses.indexOf(b.model));
  return { metres, matches, complex };
}
