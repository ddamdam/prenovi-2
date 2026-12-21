import * as T from "three";
import type { Model, Opening } from "./houseModels";
import { models, terrace120 } from "./houseModels";
export { models };
type V = [number, number, number];
type Tools = {
  box: (material: T.Material, size: V, pos: V, parent?: T.Object3D) => T.Mesh;
  group: (x: number, z: number, angle?: number) => T.Group;
  insert: (
    parent: T.Object3D,
    geom: T.BufferGeometry,
    material: T.Material,
    p: V,
  ) => T.Mesh;
  texture: (draw: (ctx: CanvasRenderingContext2D) => void) => T.Texture;
  plaster: T.MeshStandardMaterial;
  frames: T.Material;
  entry: T.Material;
  gutter: T.Material;
  pane: T.Material;
  trim: T.Material;
  dark: T.Material;
  stone: T.Material;
  warm: T.Material;
  silver: T.Material;
  roof: T.MeshStandardMaterial;
};
export function buildModel(m: Model, tools: Tools) {
  const {
    box,
    group,
    insert,
    texture,
    plaster,
    frames,
    entry,
    gutter,
    pane,
    trim,
    dark,
    stone,
    warm,
    silver,
    roof,
  } = tools;
  const { w, d, height: y, top, style } = m,
    W = w / 2,
    D = d / 2;
  const master120 = m === models["master-120"];
  const barn = style === "barn",
    gable = style === "gable",
    villaShape = m === models["prenovi-160"] || m === models["master-160k"];
  const lShape = m === models["prenovi-156"],
    stepped = m === models["prenovi-180"];
  const root = group(0, 0);
  const overhang = master120 ? 0.09 : 0.28;
  const oakInserts = new T.Group();
  root.add(oakInserts);
  const accent = new T.MeshStandardMaterial({
    color: 0x454448,
    roughness: 0.7,
  });
  const covering = (tiles: boolean) =>
    texture((c) => {
      c.fillStyle = "#eeeeed";
      c.fillRect(0, 0, 512, 512);
      if (!tiles) {
        // The standing seams are geometry. Keep their metal faces continuous.
        for (let i = 0; i < 512; i++) {
          const shade = Math.round(
            229 + 4 * Math.cos(i * 0.11) + 3 * Math.sin(i * 0.27),
          );
          c.fillStyle = "rgb(" + shade + "," + shade + "," + shade + ")";
          c.fillRect(i, 0, 1, 512);
        }
        return;
      }
      for (let i = 0; i < 512; i += 64) {
        const gradient = c.createLinearGradient(i, 0, i + 64, 0);
        gradient.addColorStop(0, "#686868");
        gradient.addColorStop(0.04, "#bbb");
        gradient.addColorStop(0.06, "#fff");
        gradient.addColorStop(0.11, "#ebebeb");
        gradient.addColorStop(0.96, "#e8e8e8");
        gradient.addColorStop(1, "#c8c8c8");
        c.fillStyle = gradient;
        c.fillRect(i, 0, 64, 512);
      }
      if (tiles)
        for (let j = 0; j < 512; j += 64) {
          c.fillStyle = "#898989";
          c.fillRect(0, j, 512, 4);
          c.fillStyle = "#fff";
          c.fillRect(0, j + 4, 512, 3);
          for (let k = 0; k < 8; k++) {
            c.fillStyle =
              "rgba(33,24,17," +
              (0.025 + 0.12 * (0.5 + 0.5 * Math.sin(k * 7.7 + j * 3.1))) +
              ")";
            c.fillRect(k * 64, j, 64, 64);
          }
        }
    });
  const seam = covering(false),
    tiles = covering(true);
  roof.vertexColors = false;
  roof.side = T.DoubleSide;
  roof.map = seam;
  roof.bumpMap = seam;
  roof.bumpScale = 0.025;
  // Clip raised standing seams to each roof plane, including the triangular hips.
  const ribs: number[] = [];
  function seams(points: V[], alongX: boolean) {
    const axis = alongX ? 0 : 2;
    const coords = points.map((p) => p[axis]);
    for (
      let v = Math.min(...coords) + 0.23;
      v < Math.max(...coords);
      v += 0.46
    ) {
      const ends: T.Vector3[] = [];
      points.forEach((p, i) => {
        const q = points[(i + 1) % points.length];
        if (p[axis] <= v === q[axis] <= v) return;
        ends.push(
          new T.Vector3(...p).lerp(
            new T.Vector3(...q),
            (v - p[axis]) / (q[axis] - p[axis]),
          ),
        );
      });
      if (ends.length !== 2) continue;
      const [a, b] = ends;
      const peak = new T.Vector3(0, 0.043, 0),
        offset = new T.Vector3(alongX ? 0.014 : 0, 0, alongX ? 0 : 0.014);
      for (const sign of [-1, 1]) {
        const c = a.clone().addScaledVector(offset, sign),
          d = b.clone().addScaledVector(offset, sign);
        const e = a.clone().add(peak),
          f = b.clone().add(peak);
        for (const pt of [c, d, f, c, f, e]) ribs.push(pt.x, pt.y, pt.z);
      }
    }
  }
  plaster.side = T.DoubleSide;
  function face(parent: T.Group, v: V[], material: T.Material) {
    if (master120 && material === plaster && v[0][0] > v[1][0])
      v = v.slice().reverse();
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(v.flat(), 3));
    const xFirst = Math.abs(v[1][0] - v[0][0]) > Math.abs(v[1][2] - v[0][2]);
    if (material === roof) seams(v, xFirst);
    g.setAttribute(
      "uv",
      new T.Float32BufferAttribute(
        material === pane
          ? v.flatMap((_, i) => [
              i === 1 || (i === 2 && v.length === 4) ? 1 : 0,
              i >= 2 ? 1 : 0,
            ])
          : v.flatMap(([x, y, z]) => [
              (xFirst ? x : z) / 3.68,
              y / (barn ? 1.84 : gable ? 1.45 : 1.04),
            ]),
        2,
      ),
    );
    g.setIndex(v.length === 4 ? [0, 1, 2, 0, 2, 3] : [0, 1, 2]);
    g.computeVertexNormals();
    insert(parent, g, material, [0, 0, 0]);
  }
  function beam(a: V, b: V, r = 0.095) {
    const start = new T.Vector3(...a),
      end = new T.Vector3(...b);
    const mid = start.clone().lerp(end, 0.5);
    const bar = box(
      trim,
      [r, r, start.distanceTo(end) + 0.035],
      [mid.x, mid.y, mid.z],
      root,
    );
    bar.lookAt(end);
  }
  function wall(
    x: number,
    z: number,
    angle: number,
    width: number,
    holes: Opening[],
  ) {
    const g = group(x, z, angle);
    // Split into horizontal courses so upper windows and ground floor doors can overlap in plan.
    const cuts = [
      ...new Set([0, y, ...holes.flatMap((o) => [o[2], o[3]])]),
    ].sort((a, b) => a - b);
    for (let j = 1; j < cuts.length; j++) {
      const low = cuts[j - 1],
        high = cuts[j];
      let cursor = -width / 2;
      function segment(end: number) {
        if (end - cursor > 0.001)
          box(
            plaster,
            [end - cursor, high - low, 0.22],
            [(end + cursor) / 2, (high + low) / 2, -0.11],
            g,
          );
      }
      for (const [center, span] of holes
        .filter((o) => o[2] <= low && o[3] >= high)
        .sort((a, b) => a[0] - b[0])) {
        segment(center - span / 2);
        cursor = center + span / 2;
      }
      segment(width / 2);
    }
    box(stone, [width, 0.17, 0.19], [0, -0.08, -0.12], g);
    for (const [u, width, base, cap, n] of holes) {
      const h = cap - base,
        v = (cap + base) / 2;
      box(n ? frames : entry, [width, h, 0.1], [u, v, -0.13], g);
      if (!n) {
        box(dark, [width - 0.12, h - 0.12, 0.03], [u, v, -0.08], g);
        box(entry, [width - 0.15, h - 0.15, 0.032], [u, v, -0.059], g);
        for (let i = 1; i < 6; i++)
          box(dark, [width - 0.15, 0.006, 0.003], [u, (i * h) / 6, -0.042], g);
        box(silver, [0.04, 0.73, 0.07], [u + 0.33, 1.1, -0.015], g);
        if (!villaShape && !barn)
          box(dark, [width + 0.65, 0.077, 0.63], [u, cap + 0.14, 0.3], g);
        box(dark, [0.115, 0.26, 0.09], [u - width / 2 - 0.23, 1.64, 0.04], g);
      } else {
        box(pane, [width - 0.14, h - 0.14, 0.018], [u, v, -0.078], g);
        for (let j = 1; j < n; j++)
          box(
            frames,
            [0.062, h, 0.045],
            [u - width / 2 + (width * j) / n, v, -0.058],
            g,
          );
        {
          // Recessed seals and sill flashings catch the light independently of the glass.
          for (const s of [-1, 1]) {
            box(
              dark,
              [0.018, h - 0.116, 0.026],
              [u + s * (width / 2 - 0.068), v, -0.063],
              g,
            );
            box(
              dark,
              [width - 0.119, 0.018, 0.026],
              [u, v + s * (h / 2 - 0.068), -0.063],
              g,
            );
          }
          if (width > 2 && base === 0)
            box(silver, [0.024, 0.28, 0.036], [u - 0.058, 1.08, -0.028], g);
        }
        if (villaShape && z === D && base > 3 && u < 2)
          box(frames, [width, 0.085, 0.09], [u, base + 0.58, -0.034], g);
        box(frames, [width + 0.05, 0.035, 0.23], [u, base + 0.017, -0.052], g);
      }
    }
    return g;
  }
  const front = wall(0, D, 0, w, m.front),
    back = wall(0, -D, 180, w, m.rear);
  wall(W, 0, 90, d, m.right || []);
  if (lShape) {
    // Garden-facing return of the long wing.
    back.clear();
    wall(-W, -0.46 + 7.46 / 2, -90, 7.46, [[0.5, 2.9, 0, 2.47, 2]]);
    wall(-3.73, -0.46, 180, 11.04, [[1.25, 5.97, 0, 2.55, 3]]);
    wall(1.79, -3.73, -90, 6.54, [[0, 2.12, 0, 2.45, 2]]);
    wall(5.52, -D, 180, 7.46, [
      [-1.62, 1.6, 0.24, 2.4, 1],
      [1.52, 1.56, 0.24, 2.4, 1],
    ]);
  } else if (stepped) {
    back.clear();
    wall(-W, 1.02, -90, d - 2.04, m.left || []);
    wall(-3.95, -3.16, 180, 4.8, [
      [0, 2.85, 0, 2.47, 2],
      [0, 2, 3.68, 5.5, 2],
    ]);
    wall(-1.55, -4.18, -90, 2.04, []);
    wall(2.4, -D, 180, 7.9, [
      [-0.14, 4.46, 0, 2.55, 3],
      [-0.6, 3.8, 3.68, 5.52, 2],
    ]);
  } else wall(-W, 0, -90, d, m.left || []);
  if (barn || gable) {
    const half = barn ? W : D,
      run = barn ? D : W;
    for (const sign of [-1, 1]) {
      const g = group(
        barn ? 0 : run * sign,
        barn ? run * sign : 0,
        barn ? (sign === 1 ? 0 : 180) : sign * 90,
      );
      face(
        g,
        [
          [-half, y, 0],
          [half, y, 0],
          [0, top, 0],
        ],
        plaster,
      );
      const z = 0.065;
      if (barn) {
        for (const [center, width, base, cap] of sign === 1
          ? m.front
          : m.rear) {
          if (base < 3) continue;
          const x1 = center - width / 2 + 0.035,
            x2 = center + width / 2 - 0.035;
          const heightAt = (x: number) =>
            Math.max(cap + 0.12, top - 0.59 - (Math.abs(x) * (top - y)) / half);
          const a = heightAt(x1),
            b = heightAt(x2);
          if (m === models["prenovi-113"] && sign === 1) {
            face(
              oakInserts,
              [
                [x1, cap, D + z + 0.008],
                [x2, cap, D + z + 0.008],
                [x2, b, D + z + 0.008],
                [x1, a, D + z + 0.008],
              ],
              warm,
            );
          }
          face(
            g,
            [
              [x1, cap, z],
              [x2, cap, z],
              [x2, b, z],
              [x1, a, z],
            ],
            pane,
          );
          for (const [x, h] of [
            [x1, a],
            [x2, b],
          ])
            box(frames, [0.075, h - cap, 0.1], [x, (cap + h) / 2, z], g);
          box(frames, [width, 0.08, 0.19], [center, cap, z - 0.04], g);
          box(
            frames,
            [Math.hypot(x2 - x1, b - a) + 0.08, 0.085, 0.1],
            [center, (a + b) / 2, z],
            g,
          ).rotation.z = Math.atan2(b - a, x2 - x1);
        }
      } else if (master120 && sign === 1) {
        // Recess the terrace elevation inside a projecting plaster surround.
        const { span, peak } = terrace120,
          sill = peak - (span * (top - y)) / half;
        const outer = 0.116;
        for (const dir of [-1, 1]) {
          const u = dir * span,
            edge = dir * half;
          box(
            plaster,
            [half - span, y, outer],
            [(u + edge) / 2, y / 2, outer / 2],
            g,
          );
          face(
            g,
            [
              [u, sill, outer],
              [edge, y, outer],
              [0, top, outer],
              [0, peak, outer],
            ],
            plaster,
          );
          face(
            g,
            [
              [u, sill, 0],
              [u, sill, outer],
              [0, peak, outer],
              [0, peak, 0],
            ],
            plaster,
          );
          face(
            g,
            [
              [u, y, outer],
              [u, sill, outer],
              [edge, y, outer],
            ],
            plaster,
          );
          face(
            g,
            [
              [edge, y, 0],
              [edge, y, outer],
              [0, top, outer],
              [0, top, 0],
            ],
            plaster,
          );
        }
        // Slatted timber runs from the threshold to the rake beside the fixed light.
        const panel = new T.MeshStandardMaterial({ color: 0x493024 });
        face(
          g,
          [
            [-0.9, 0, 0.006],
            [0, 0, 0.006],
            [0, peak, 0.006],
            [-0.9, peak - (0.9 * (top - y)) / half, 0.006],
          ],
          panel,
        );
        for (let i = 0; i < 20; i++) {
          const u = -0.9 + (i + 0.5) * 0.045,
            h = peak + (u * (top - y)) / half;
          box(warm, [0.032, h, 0.042], [u, h / 2, 0.032], g);
        }
        face(
          g,
          [
            [0, sill, 0.015],
            [span, sill, 0.015],
            [0, peak, 0.015],
          ],
          pane,
        );
        box(
          frames,
          [0.085, peak - sill, 0.08],
          [0.035, (sill + peak) / 2, 0.043],
          g,
        );
        box(
          frames,
          [0.055, (peak - sill) / 2, 0.062],
          [span / 2, sill + (peak - sill) / 4, 0.042],
          g,
        );
        box(frames, [span, 0.074, 0.125], [span / 2, sill, 0.056], g);
        box(
          frames,
          [Math.hypot(span, peak - sill), 0.086, 0.072],
          [span / 2, (peak + sill) / 2 - 0.031, 0.043],
          g,
        ).rotation.z = Math.atan2(sill - peak, span);
      }
    }
    const over = barn ? 0.075 : overhang;
    const roofPoint = (u: number, v: number, t: number): V =>
      barn ? [u, t, v] : [v, t, u];
    for (const sign of [-1, 1]) {
      const u = sign * (half + over),
        r = run + over,
        edge = y - (over * (top - y)) / half + 0.09;
      const a = roofPoint(u, -r, edge),
        b = roofPoint(u, r, edge),
        c = roofPoint(0, r, top + 0.09),
        e = roofPoint(0, -r, top + 0.09);
      face(root, [a, b, c, e], roof);
      beam(a, b, 0.15);
      beam(b, c, 0.16);
      beam(e, a, 0.16);
    }
    beam(
      roofPoint(0, -run - over, top + 0.1),
      roofPoint(0, run + over, top + 0.1),
      0.115,
    );
    if (barn) {
      for (const g of [front, back]) {
        box(accent, [w - 0.97, 0.36, 0.19], [0, 2.72, 0.05], g);
        for (const side of [-1, 1]) {
          box(accent, [0.37, 2.56, 0.09], [side * (W - 0.71), 1.28, 0.032], g);
        }
        box(trim, [w - 1, 0.12, 0.87], [0, 2.61, 0.39], g);
      }
    }
  } else if (style === "flat") {
    box(roof, [w + 0.04, 0.14, d + 0.04], [0, y, 0]);
    for (const sign of [-1, 1]) {
      box(trim, [w + 0.1, 0.1, 0.11], [0, y, sign * D]);
      box(trim, [0.11, 0.1, d], [sign * W, y, 0]);
    }
  } else {
    function hip(
      x: number,
      z: number,
      width: number,
      depth: number,
      high: number,
    ) {
      const a = width / 2 + 0.5,
        b = depth / 2 + 0.5,
        l = y - 0.045;
      const p: V = [x - a, l, z - b],
        q: V = [x + a, l, z - b],
        r: V = [x + a, l, z + b],
        s: V = [x - a, l, z + b];
      const u = Math.max(0.001, a - b),
        v = Math.max(0, b - a);
      const left: V = [x - u, high, z - v],
        right: V = [x + u, high, z + v];
      const panels: V[][] =
        a >= b
          ? [
              [p, q, right, left],
              [q, r, right],
              [r, s, left, right],
              [s, p, left],
            ]
          : [
              [p, q, left],
              [q, r, right, left],
              [r, s, right],
              [s, p, left, right],
            ];
      for (const side of panels) {
        face(root, side, roof);
        beam(side[0], side[1], 0.17);
        beam(side[1], side[2], 0.085);
      }
      beam(left, right);
    }
    if (lShape) {
      hip(0, 3.27, w, 7.46, top);
      hip(5.52, 0, 7.46, d, top + 0.015);
    } else if (stepped) {
      hip(0, 1.02, w, d - 2.04, top);
      hip(2.4, 0, 7.9, d, top + 0.01);
    } else hip(0, 0, w, d, top);
  }
  if (villaShape) {
    box(accent, [7.89, 0.26, 0.97], [-1.13, 2.74, 0.46], front);
    box(dark, [7.91, 0.042, 1.01], [-1.13, 2.89, 0.46], front);
    box(accent, [0.34, 2.68, 0.97], [2.64, 1.34, 0.46], front);
    box(accent, [0.22, 2.64, 0.97], [-4.965, 1.32, 0.46], front);
    box(accent, [1.16, 1.07, 0.04], [3.75, 3.085, 0.01], front);
    box(accent, [1.16, y - 5.61, 0.04], [3.75, (5.61 + y) / 2, 0.01], front);
    box(dark, [5.7, 0.12, 0.8], [-1.9, 2.69, 0.36], back);
    if (style === "hip")
      box(accent, [w + 0.97, 0.14, d + 0.97], [0, y - 0.18, 0]);
  }
  if (stepped) {
    box(stone, [w, 0.25, 0.25], [0, 2.97, 0.055], front);
    box(stone, [7.9, 0.25, 0.25], [-2.4, 2.97, 0.055], back);
  }
  for (const sign of [-1, 1])
    box(gutter, [0.095, y, 0.105], [sign * (W - 0.17), y / 2, 0.055], front);
  if (!barn && style !== "flat") {
    for (const sign of [-1, 1]) {
      if (sign === -1 && (stepped || lShape)) continue;
      const edge = gable ? overhang : 0.5;
      box(
        gutter,
        [w + 2 * edge, 0.12, 0.12],
        [
          0,
          y - (master120 ? 0.075 : gable ? 0.16 : 0.085),
          sign * (D + edge + 0.07),
        ],
      );
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(ribs, 3));
  geo.computeVertexNormals();
  trim.side = T.DoubleSide;
  const standing = insert(root, geo, trim, [0, 0, 0]);
  return (profile: string, lightBrick: boolean) => {
    oakInserts.visible = lightBrick;
    if (m === models["prenovi-113"])
      accent.color.set(lightBrick ? plaster.color : 0x454448);
    standing.visible = profile === "seam" && style !== "flat";
    roof.roughness = profile === "tile" ? 0.68 : 0.44;
    roof.map = roof.bumpMap = profile === "tile" ? tiles : seam;
  };
}
