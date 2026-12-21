/** Bake an interlocking ceramic profile in actual roof coordinates. The
 * underlying Unreal mesh includes raised metal seams. Project through these
 * onto the two uninterrupted slopes before sampling the tile relief. */
const slope = 314 / 435;
const run = 444 * Math.hypot(1, slope);
const frac = (x) => x - Math.floor(x);
const roll = new Float32Array(512);
for (let i = 0; i < roll.length; i++) {
  const t = (i + 0.5) / roll.length;
  // Broad shallow pan, asymmetric barrel and shaded overlap.
  roll[i] =
    1 -
    0.065 * Math.cos(2 * Math.PI * (t - 0.3)) +
    0.192 * Math.exp(-(((t - 0.68) / 0.115) ** 2)) -
    0.26 * Math.exp(-(((t - 0.93) / 0.092) ** 2)) -
    0.105 * Math.exp(-(((t - 0.82) / 0.026) ** 2));
}
const variation = Float32Array.from(
  { length: 1024 },
  (_, i) => 0.94 + 0.12 * frac(Math.sin(26.56 * i + 87.41) * 9721.52),
);
function relief(u, v) {
  const col = Math.floor(u);
  const a = frac(u);
  const offset = 0.055 * Math.cos(6.283 * (a - 0.78));
  const row = Math.floor(v - offset);
  const b = frac(v - offset);
  const lap =
    b < 0.17
      ? 0.53 + 2.53 * b
      : b > 0.93
        ? 1.12 - (1 - b) * 1.7
        : 0.961 + 0.04 * b;
  const clay = variation[(row * 83 + col) & 1023];
  return lap * clay * roll[(a * 512) | 0];
}
module.exports =
  ({ cx, cy, cz, rx, ry, pitch, level, focal, width, height }, rgb, photo) =>
  (p, h, k, sign) => {
    // 60 columns, 15 courses. Integrate the projected pixel footprint
    // instead of point sampling even when the slope is nearly edge-on.
    const d = 637 - cz - sign * slope * cy;
    let shade = 0;
    for (let i = 0; i < 16; i++) {
      const u = h + ((((i * 5) % 16) + 0.5) / 16 - 0.5) / focal;
      const v =
        k + ((((i * 7 + Math.floor(i / 4)) % 16) + 0.5) / 16 - 0.5) / focal;
      const forward = level - pitch * v;
      const dy = ry * u - rx * forward;
      const t = d / (pitch + level * v + sign * slope * dy);
      const x = cx + t * (rx * u + ry * forward);
      const y = sign * (cy + t * dy);
      shade += relief((840 + x) / 28, (y * 15) / 444);
    }
    // Estimate irradiance across each standing seam, rejecting adjoining
    // trim and sky. Keep broad tree shadows in the original lighting.
    let sum = 0,
      weight = 0;
    for (let y = -8; y <= 8; y += 4)
      for (let x = -10; x <= 10; x += 2) {
        const j = 3 * (p + x + y * width);
        if (rgb[j] !== 3) continue;
        const l = (photo[j] + 2 * photo[j + 1] + photo[j + 2]) / 4;
        const w = l * l * (1.3 - 0.003 * (x * x + y * y));
        sum += w * l;
        weight += w;
      }
    const l = sum / Math.max(1, weight);
    const diffuse = Math.min(153, 101 + (l - 103) * 0.55);
    rgb[3 * p + 1] = Math.min(255, Math.round((diffuse * shade) / 16));
    rgb[3 * p + 2] = Math.round(l);
  };
