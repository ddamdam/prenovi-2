import type { Finish } from "../starterScene";

// R identifies the visible surface in the Unreal camera. On the entry G/B
// store wrapping UVs. On roof slopes G stores prefiltered tile lighting.
const clamp = (x: number) => Math.max(0, Math.min(1, x));
function noise(x: number, y: number) {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return n - Math.floor(n) - 0.5;
}

function patterns() {
  const oak = new Float32Array(65536);
  const brick = new Uint8ClampedArray(65536 * 3);
  for (let v = 0; v < 256; v++) {
    for (let u = 0; u < 256; u++) {
      const i = (v << 8) | u;
      const grain = noise(u, v);
      // Eight vertical boards per 1.04 m. Long fibres and the dark reveal
      // are sampled together, so narrow boards retain their shading in motion.
      const fibre = u + 0.9 * Math.sin((v * Math.PI) / 128 + u * 0.031);
      const slat = u % 32;
      const bevel =
        slat < 3 ? 0.55 + slat * 0.1 : slat < 6 ? 1.08 : slat > 29 ? 0.88 : 1;
      oak[i] =
        bevel *
        (1 +
          0.14 * noise(u >> 5, 1) +
          0.048 * Math.sin(fibre * 2.8) +
          0.037 * Math.sin(fibre * 0.72) +
          0.046 * grain +
          0.07 * noise(u, 5));

      // Running bond. The two axes have different physical repeat lengths.
      const y = (v * 12) / 256,
        row = Math.floor(y);
      const x = (u + (row & 1) * 32) % 256;
      const tone = noise(x >> 6, row);
      const edge = Math.min(
        x % 64,
        64 - (x % 64),
        Math.min(y - row, 1 - y + row) * 21,
      );
      const mortar = clamp((2.5 - edge + 0.4 * grain) / 2.7);
      const shade =
        1 + 0.24 * tone + 0.11 * grain + 0.08 * noise(x >> 2, v >> 2);
      const body = shade * (1 - mortar);
      brick[3 * i] = 171 * body + 155 * mortar;
      brick[3 * i + 1] = (78 + 23 * tone) * body + 141 * mortar;
      brick[3 * i + 2] = (48 + 19 * tone) * body + 125 * mortar;
    }
  }
  return { oak, brick };
}
let samples: ReturnType<typeof patterns> | undefined;

function rgb(hex: string) {
  const n = parseInt(hex.slice(1), 16);
  return [n >> 16, (n >> 8) & 255, n & 255];
}

// Always start from the original render, even when only one swatch changed.
export function finishPixels(
  frame: ImageData,
  mask: ImageData,
  f: Finish,
): void {
  const p = frame.data,
    m = mask.data;
  const tile = f.profile === "tile";
  const colors = [
    [],
    rgb(f.plaster),
    rgb(f.plaster),
    rgb(f.roof),
    rgb(f.roof),
    rgb(f.frames),
    rgb(f.entry),
    rgb(f.gutter),
    rgb(f.deck),
  ];
  const active = [
    false,
    f.plaster !== "#fcfaf4",
    f.cladding !== "stucco" || f.plaster !== "#fcfaf4",
    tile || f.roof !== "#676b6c",
    tile || f.roof !== "#676b6c",
    f.frames !== "#373c3e",
    f.entry !== "#373c3e",
    f.gutter !== "#42464a",
    f.deck !== "none",
    false,
  ];
  samples ??= patterns();
  const { oak, brick } = samples;
  const stride = 4 * frame.width;
  for (let i = 0; i < m.length; i += 4) {
    const id = m[i];
    if (!active[id]) continue;
    const r = p[i],
      g = p[i + 1],
      b = p[i + 2];
    const light = (r + 2 * g + b) * 0.25;
    const color = colors[id];
    const uv = m[i + 1] | (m[i + 2] << 8);
    let red, green, blue;
    if (id === 2 && f.cladding !== "stucco") {
      const ambient = light / 235;
      if (f.cladding === "wood") {
        const wood = oak[uv] * ambient;
        red = 187 * wood;
        green = 131 * wood;
        blue = 83 * wood;
      } else {
        red = brick[3 * uv] * ambient;
        green = brick[3 * uv + 1] * ambient;
        blue = brick[3 * uv + 2] * ambient;
      }
      red += (r - light) * 0.6;
      green += (g - light) * 0.6;
      blue += (b - light) * 0.6;
    } else if (id <= 2) {
      red = (r * color[0]) / 252;
      green = (g * color[1]) / 250;
      blue = (b * color[2]) / 244;
    } else if (id <= 4) {
      // The ceramic profile is integrated over the pixel footprint in the
      // orbit bake. Do not mix the metal ribs back into the tile shadows.
      let level = tile && id === 3 ? m[i + 1] : light;
      // Roll off sunlit ridges before the red channel clips.
      if (level > 158) level = 158 + (level - 158) * 0.38;
      const k = level / (tile ? 115 : 120);
      const reflection = tile ? 0 : Math.min(0.65, level / 260);
      red = k * color[0] + (r - light) * reflection;
      green = k * color[1] + (g - light) * reflection;
      blue = k * color[2] + (b - light) * reflection;
    } else if (id === 8) {
      // The reference deck is dark-stained. Preserve its grain, sunlight
      // and contact shadows, while giving walnut and larch separate albedos.
      red = (r * color[0]) / 164;
      green = (g * color[1]) / 105;
      blue = (b * color[2]) / 78;
    } else {
      // A low diffuse floor retains legibility on narrow shaded frames.
      const k = 0.34 + Math.min(0.52, light * 0.007);
      const sheen = (light - 65) * 0.31;
      red = k * color[0] + sheen + (r - light) * 0.44;
      green = k * color[1] + sheen + (g - light) * 0.44;
      blue = k * color[2] + sheen + (b - light) * 0.44;
    }
    // Soften the silhouette by less than a pixel. Adjacent material IDs
    // never receive another surface's colour.
    const edges =
      Number(m[i - 4] !== id) +
      Number(m[i + 4] !== id) +
      Number(m[i - stride] !== id) +
      Number(m[i + stride] !== id);
    const mix = 1 - edges * (id >= 5 && id <= 7 ? 0.17 : 0.115);
    p[i] = r + (red - r) * mix;
    p[i + 1] = g + (green - g) * mix;
    p[i + 2] = b + (blue - b) * mix;
  }
}
