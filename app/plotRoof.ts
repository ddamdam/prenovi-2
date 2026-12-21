import { models, starter87 } from "./houseModels";
import type { XY } from "./plotGeometry";

// Project the same approximate envelopes as the configurator into the local
// axes of the matched minimum plot. Coordinates and offsets are in metres.
export function plotFrame(rect: XY[], slug: string) {
  const { w, d } = slug === "prenovi-87" ? starter87 : models[slug];
  const [a, b, c, e] = rect;
  const length = (p: XY) => Math.hypot(p[0] - a[0], p[1] - a[1]);
  const rotated = length(b) < length(e) !== w < d;
  const x = rotated ? e : b;
  const center: XY = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2];
  // Keep the frame right handed when the matching rectangle was rotated.
  // Swapping the two axes alone mirrors the L-shaped floor plans.
  return { center, angle: Math.atan2(x[1] - a[1], x[0] - a[0]) };
}

export function roofFaces(rect: XY[], slug: string) {
  const { w, d, style } = slug === "prenovi-87" ? starter87 : models[slug];
  const { center, angle } = plotFrame(rect, slug);
  const cos = Math.cos(angle),
    sin = Math.sin(angle);
  function point(u: number, v: number): XY {
    return [center[0] + u * cos - v * sin, center[1] + u * sin + v * cos];
  }
  const faces: { ring: XY[]; color: string }[] = [];
  function wing(cx: number, cy: number, width: number, depth: number) {
    const vertical = depth > width;
    const run = Math.max(width, depth) / 2;
    const half = Math.min(width, depth) / 2;
    const local = (u: number, v: number) =>
      vertical ? point(cx - v, cy + u) : point(cx + u, cy + v);
    const p = local(-run, -half),
      q = local(run, -half),
      r = local(run, half),
      s = local(-run, half);
    if (style === "flat") {
      faces.push({ ring: [p, q, r, s], color: "#c8c9c4" });
      return;
    }
    const hip = style === "hip" ? half : 0;
    const l = local(-run + hip, 0),
      h = local(run - hip, 0);
    faces.push(
      { ring: [p, q, h, l], color: "#626d74" },
      { ring: [s, l, h, r], color: "#253038" },
    );
    if (hip)
      faces.push(
        { ring: [p, l, s], color: "#414c52" },
        { ring: [q, r, h], color: "#869098" },
      );
  }
  if (slug === "prenovi-156") {
    wing(0, -3.27, w, 7.46);
    wing(5.52, 0, 7.46, d);
  } else if (slug === "prenovi-180") {
    wing(0, -1.02, w, d - 2.04);
    wing(2.4, 0, 7.9, d);
  } else wing(0, 0, w, d);
  return faces;
}
