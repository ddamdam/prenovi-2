// Rasterise the same geometry and cameras as export.cjs and orbit.py.
// Node unreal/finish-masks.cjs [frame indices...] (default all frames).
// Red channel: integer ID. Entry stores UVs. Roof stores prefiltered light.
// Avoid palette quantisation. Every colour channel contains data.
const fs = require("node:fs");
const path = require("node:path");
const sharp = require(
  require.resolve("sharp", { paths: [require.resolve("next")] }),
);
const directory =
  process.env.PRENOVI_TURN_OUT ||
  path.join(__dirname, "../public/master-120/turn");
const width = 1440,
  height = 900;
const focal = width / 2 / Math.tan((31 * Math.PI) / 180);
const pixels = width * height;

function data(name, field, Type) {
  const buffer = fs.readFileSync(
    path.join(__dirname, "Temp", name + "." + field),
  );
  return new Type(buffer.buffer, buffer.byteOffset, buffer.byteLength / 4);
}

// Each range is a contiguous group of vertices in the UE Terrace export.
// Keep glazing and foliage as depth-writing occluders. Neither receives tint.
function geometry(name, count, material) {
  const v = data(name, "vertices", Float32Array);
  // The legacy Terrace export ended with 8,400 disconnected leaf triangles
  // used as a light cookie. Exclude these from the orbit's depth pass.
  const legacy = name === "diffuse" && v.length === 655571 * 11;
  if (!legacy && v.length !== count * 11)
    throw Error(
      name +
        ": geometry changed; check the material ranges before regenerating masks",
    );
  const index = data(name, "indices", Uint32Array).subarray(
    0,
    legacy ? -25200 : undefined,
  );
  const ids = new Uint8Array(index.length / 3);
  for (let i = 0; i < index.length; i += 3) ids[i / 3] = material(index[i], v);
  return {
    v: v.subarray(0, count * 11),
    index,
    ids,
    s: new Float64Array(count * 3),
  };
}
const scene = [
  geometry("plaster", 1068, () => 1),
  geometry("Metal", 2552, (i, v) => {
    if (i < 4 || (i >= 76 && i < 80) || (i >= 176 && i < 1064)) return 3; // sheets and standing seams
    if (i < 1064) return 4; // eaves, verge and ridge
    const r = Math.round(
      (1.055 * Math.pow(v[11 * i + 8], 1 / 2.4) - 0.055) * 255,
    );
    if (r === 0x37) return 5;
    if (r === 0x34) return 7;
    return 0; // handles
  }),
  geometry("pane", 219, () => 0),
  geometry("Timber", 49152, (i) =>
    i >= 480 && i < 12900 ? 8 : i >= 12900 && i < 48380 ? 9 : 0,
  ),
  geometry("diffuse", 630371, (i) => {
    // Include the narrow door rebates and groove faces. Otherwise they
    // become discontinuous black lines when the white finish is selected.
    if (i >= 312 && i < 504) return 6;
    if (i >= 1204 && i < 83110) return 9;
    return 0;
  }),
];

function render(frame, photo) {
  const angle = (frame * Math.PI) / 60;
  // Unreal centimetres, +Z up. Camera roll is zero.
  const cx = 2340 * Math.sin(angle),
    cy = 2340 * Math.cos(angle),
    cz = 420;
  const distance = Math.hypot(74 - cx, cy),
    radius = Math.hypot(distance, 254 - cz);
  const rx = cy / distance,
    ry = (74 - cx) / distance;
  const pitch = (254 - cz) / radius,
    level = distance / radius;
  const depth = new Float32Array(pixels),
    rgb = Buffer.alloc(pixels * 3);
  for (const { v, index, s, ids } of scene) {
    for (let i = 0, j = 0; i < v.length; i += 11, j += 3) {
      const x = v[i] - cx,
        y = v[i + 1] - cy,
        z = v[i + 2] - cz;
      const front = ry * x - rx * y;
      const inv = 1 / (front * level + z * pitch);
      s[j] = width / 2 + (rx * x + ry * y) * focal * inv - 0.5;
      s[j + 1] = height / 2 + (front * pitch - z * level) * focal * inv - 0.5;
      s[j + 2] = inv;
    }
    for (let i = 0; i < index.length; i += 3) {
      const a = 3 * index[i],
        b = 3 * index[i + 1],
        c = 3 * index[i + 2];
      const ax = s[a],
        ay = s[a + 1],
        az = s[a + 2];
      const bx = s[b],
        by = s[b + 1],
        bz = s[b + 2];
      const dx = s[c],
        dy = s[c + 1],
        dz = s[c + 2];
      if (az <= 0 || bz <= 0 || dz <= 0) continue;
      const x0 = Math.max(0, Math.ceil(Math.min(ax, bx, dx))),
        x1 = Math.min(width - 1, Math.floor(Math.max(ax, bx, dx)));
      if (x0 > x1) continue;
      const y0 = Math.max(0, Math.ceil(Math.min(ay, by, dy))),
        y1 = Math.min(height - 1, Math.floor(Math.max(ay, by, dy)));
      if (y0 > y1) continue;
      const area = (bx - ax) * (dy - ay) - (by - ay) * (dx - ax);
      if (Math.abs(area) < 1e-8) continue;
      const id = ids[i / 3];
      const sx = (dy - ay) / area,
        sy = (ax - dx) / area,
        tx = (ay - by) / area,
        ty = (bx - ax) / area;
      for (let y = y0; y <= y1; y++) {
        let u = (x0 - ax) * sx + (y - ay) * sy,
          w = (x0 - ax) * tx + (y - ay) * ty;
        for (let x = x0; x <= x1; x++, u += sx, w += tx) {
          if (u < 0 || w < 0 || u + w > 1) continue;
          const p = y * width + x;
          const iz = az + u * (bz - az) + w * (dz - az);
          if (iz <= depth[p]) continue;
          depth[p] = iz;
          rgb[3 * p] = id;
        }
      }
    }
  }
  if (!photo)
    return {
      rgb,
      depth,
      camera: { cx, cy, cz, rx, ry, pitch, level, focal, width, height },
    };
  const tile = require("./tile-profile.cjs")(
    { cx, cy, cz, rx, ry, level, pitch, focal, width, height },
    rgb,
    photo,
  );
  for (let p = 0; p < pixels; p++) {
    const id = rgb[3 * p];
    if (id !== 1 && id !== 3) continue;
    // Unproject pixel centres to reconstruct world-space UVs, even at grazing angles.
    const d = 1 / depth[p];
    const h = ((p % width) + 0.5 - width / 2) / focal;
    const k = (height / 2 - Math.floor(p / width) - 0.5) / focal;
    const forward = level - pitch * k;
    const x = cx + d * (rx * h + ry * forward);
    const y = cy + d * (ry * h - rx * forward);
    const z = cz + d * (pitch + level * k);
    if (id === 1) {
      if (y < 413 || Math.abs(x - 205) >= 146 || z >= 261) continue;
      rgb[3 * p] = 2;
      rgb[3 * p + 1] = Math.floor(((x - 205) * 256) / 104) & 255;
      rgb[3 * p + 2] = Math.floor((z * 256) / 99.6) & 255;
    } else {
      tile(p, h, k, Math.sign(y));
    }
  }
  return {
    rgb,
    depth,
    camera: { cx, cy, cz, rx, ry, pitch, level, focal, width, height },
  };
}

async function run() {
  const frames =
    process.argv.length > 2
      ? process.argv.slice(2).map(Number)
      : Array.from({ length: 120 }, (_, i) => i);
  for (const frame of frames) {
    if (!Number.isInteger(frame) || frame < 0 || frame >= 120)
      throw Error("Invalid frame");
    const photo = await sharp(
      path.join(
        __dirname,
        "Temp",
        "orbit-v2",
        "view-" + String(frame).padStart(3, "0") + ".png",
      ),
    )
      .removeAlpha()
      .raw()
      .toBuffer();
    const { rgb } = render(frame, photo);
    const out = path.join(directory, "m" + frame + ".png");
    const result = await sharp(rgb, { raw: { width, height, channels: 3 } })
      .png({ compressionLevel: 7, adaptiveFiltering: true })
      .toFile(out);
    console.log(frame, result.size);
  }
}
module.exports = { render };
if (require.main === module)
  run().catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
