// Second 3D pass for the MASTER 120 orbit. World axes, depth and lenses match
// the UE path tracer. Keep a single set of landscaping for both deck states.
const fs = require("node:fs"),
  path = require("node:path"),
  T = require("three"),
  ts = require("typescript");
const sharp = require(
  require.resolve("sharp", { paths: [require.resolve("next")] }),
);
const { render } = require("./finish-masks.cjs");
require.extensions[".ts"] = (mod, file) =>
  mod._compile(
    ts.transpileModule(fs.readFileSync(file, "utf8"), {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
      },
    }).outputText,
    file,
  );
const { foliage } = require("../app/orbitGarden.ts");
const dir =
  process.env.PRENOVI_TURN_OUT ||
  path.join(__dirname, "../public/master-120/turn");
const base = path.join(__dirname, "Temp");
const seed = () => {
  let s = 1594;
  return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296;
};
const random = seed(),
  scene = new T.Group(),
  plants = foliage(scene, random);
const shade = new Float32Array(2048 * 2048).fill(1);
function shadow(x, z, rx, rz, a) {
  for (let j = Math.floor((z - rz) * 50); j <= (z + rz) * 50; j++)
    for (let i = Math.floor((x - rx) * 50); i <= (x + rx) * 50; i++) {
      const k = 1 - ((x - i / 50) / rx) ** 2 - ((z - j / 50) / rz) ** 2;
      if (k > 0) shade[(1024 + j) * 2048 + 1024 + i] *= 1 - a * k * k;
    }
}
function box(x, z, w, d, y, h, color) {
  const mesh = new T.Mesh(
    new T.BoxGeometry(w, h, d),
    new T.MeshStandardMaterial({ color }),
  );
  mesh.position.set(x, y + h / 2, z);
  scene.add(mesh);
}
// Entry landing, long sandstone treads and downward facing path lights.
const entry = 2.05;
box(entry, 5.02, 1.66, 1.36, -0.15, 0.095, 0x806f5d);
box(entry, 5.02, 1.72, 1.36, -0.056, 0.048, 0xe1d6c3);
for (let i = 0; i < 14; i++) {
  const z = 6.125 + i * 0.82;
  box(
    entry,
    z,
    1.66,
    0.745,
    -0.158,
    0.048,
    [0xd6cbb9, 0xcac1b2, 0xd1c7b9][i % 3],
  );
  shadow(entry, z, 1.35, 0.8, 0.44);
}
for (const side of [-1, 1]) {
  for (const i of [0, 1, 2]) {
    const x = entry + side * 1.14,
      z = 6.22 + i * 3.28;
    box(x, z, 0.095, 0.095, -0.16, 0.46, 0x313332);
    box(x, z, 0.089, 0.089, 0.3, 0.057, 0xffebb5);
    box(x, z, 0.11, 0.11, 0.357, 0.034, 0x30332e);
    shadow(x - 0.08, z - 0.045, 0.24, 0.18, 0.64);
  }
}
// Staggered islands of grasses, white flowers, salvia and clipped shrubs.
for (const [x, z, n, h] of [
  [-0.17, 7.53, 7, 0.63],
  [4.28, 8.35, 7, 0.64],
  [-11.6, -4, 14, 0.91],
  [8.2, -9.6, 18, 0.89],
  [-6.3, -11, 15, 0.9],
  [12.1, 7.4, 12, 0.87],
  [-10, 9.3, 18, 0.89],
]) {
  for (let i = 0; i < n; i++) {
    const a = 2.4 * i,
      r = Math.sqrt(i) * 0.45;
    const u = x + r * Math.sin(a),
      v = z + r * Math.cos(a);
    const size = h * (0.73 + 0.36 * random());
    if (i % 5 === 0) plants.bush(u, -0.15, v, size * 0.82, size * 0.87);
    else if (i % 3 === 0) plants.featherGrass(u, v, size * 1.31);
    else plants.clump(u, v, size, i % 2 ? 1 : 2);
    shadow(u, v, 0.88, 0.84, 0.56);
    shadow(u - 0.31, v - 0.17, 0.95, 0.81, 0.31);
  }
}
// A soft boundary, low enough to keep the building visible in every view.
for (const side of [-1, 1])
  for (let i = -16; i <= 16; i++) {
    for (const axis of [0, 1]) {
      const x = axis ? side * 17.9 : i * 1.08,
        z = axis ? i * 1.02 : side * 16.95;
      if (z > 0 && Math.abs(x - entry) < 1.9) continue;
      const h = 1.02 + 0.5 * random();
      plants.bush(x, -0.15, z, 1.02, h, false, 425);
      shadow(x, z, 1.37, 1.32, 0.68);
    }
  }
plants.finish();
scene.updateMatrixWorld(true);
const clamp = (x) => Math.max(0, Math.min(1, x));
const byte = (x) => Math.max(0, Math.min(255, Math.round(x)));
const srgb = (x) => Math.min(255, 255 * Math.pow(x, 0.4545));
const objects = scene.children.map((o) => {
  const g = o.geometry,
    { position, normal, color } = g.attributes;
  const v = new Float32Array(position.count * 6);
  for (let i = 0; i < position.count; i++) {
    const j = i * 6;
    v[j] = (position.getX(i) + o.position.x) * 100;
    v[j + 1] = (position.getZ(i) + o.position.z) * 100;
    v[j + 2] = (position.getY(i) + o.position.y) * 100;
    const nd =
      0.741 * normal.getX(i) + 0.446 * normal.getZ(i) + 0.5 * normal.getY(i);
    const lit = color?.array;
    const l = lit
      ? (0.72 + 0.42 * Math.abs(nd)) *
        (0.64 + 0.43 * clamp((v[j + 2] + 15) / 42))
      : 0.54 + 0.38 * Math.max(0, nd) + 0.18 * normal.getY(i);
    v[j + 3] = srgb(lit ? lit[3 * i] : o.material.color.r) * l;
    v[j + 4] = srgb(lit ? lit[3 * i + 1] : o.material.color.g) * l;
    v[j + 5] = srgb(lit ? lit[3 * i + 2] : o.material.color.b) * l;
  }
  return { v, idx: g.index.array, leaf: !!color };
});
// Rasterise landscape geometry at twice the destination sampling rate.
function landscape({ camera, depth }) {
  const {
    width: w,
    height: h,
    cx,
    cy,
    cz,
    rx,
    ry,
    pitch,
    level,
    focal,
  } = camera;
  const W = w * 2,
    H = h * 2;
  const rgba = Buffer.alloc(W * H * 4),
    zbuf = new Float32Array(W * H);
  for (const { v, idx, leaf } of objects) {
    const s = new Float32Array(v.length / 2);
    for (let j = 0, k = 0; j < v.length; j += 6, k += 3) {
      const x = v[j] - cx,
        y = v[j + 1] - cy,
        z = v[j + 2] - cz;
      const front = ry * x - rx * y,
        inv = 1 / (front * level + z * pitch);
      s[k] = w + 2 * (rx * x + ry * y) * focal * inv - 0.5;
      s[k + 1] = h + 2 * (front * pitch - z * level) * focal * inv - 0.5;
      s[k + 2] = inv;
    }
    for (let i = 0; i < idx.length; i += 3) {
      const a = 3 * idx[i],
        b = 3 * idx[i + 1],
        c = 3 * idx[i + 2];
      const ax = s[a],
        ay = s[a + 1],
        az = s[a + 2],
        bx = s[b],
        by = s[b + 1],
        bz = s[b + 2],
        dx = s[c],
        dy = s[c + 1],
        dz = s[c + 2];
      if (az <= 0 || bz <= 0 || dz <= 0) continue;
      const x0 = Math.max(0, Math.ceil(Math.min(ax, bx, dx))),
        x1 = Math.min(W - 1, Math.floor(Math.max(ax, bx, dx)));
      if (x0 > x1) continue;
      const y0 = Math.max(0, Math.ceil(Math.min(ay, by, dy))),
        y1 = Math.min(H - 1, Math.floor(Math.max(ay, by, dy)));
      if (y0 > y1) continue;
      const area = (bx - ax) * (dy - ay) - (by - ay) * (dx - ax);
      if (Math.abs(area) < 1e-8) continue;
      const sx = (dy - ay) / area,
        sy = (ax - dx) / area,
        tx = (ay - by) / area,
        ty = (bx - ax) / area;
      for (let y = y0; y <= y1; y++) {
        let u = (x0 - ax) * sx + (y - ay) * sy,
          t = (x0 - ax) * tx + (y - ay) * ty;
        for (let x = x0; x <= x1; x++, u += sx, t += tx) {
          if (u < 0 || t < 0 || u + t > 1) continue;
          const p = y * W + x,
            iz = az + u * (bz - az) + t * (dz - az);
          if (iz <= zbuf[p] || iz <= depth[(y >> 1) * w + (x >> 1)]) continue;
          zbuf[p] = iz;
          const grain = leaf
            ? 0
            : ((Math.imul(x, 11947) ^ Math.imul(y, 33713)) & 15) - 7;
          for (let l = 0; l < 3; l++)
            rgba[4 * p + l] = byte(
              (1 - u - t) * v[a * 2 + l + 3] +
                u * v[b * 2 + l + 3] +
                t * v[c * 2 + l + 3] +
                grain,
            );
          rgba[4 * p + 3] = 255;
        }
      }
    }
  }
  return rgba;
}
async function main() {
  fs.mkdirSync(dir, { recursive: true });
  const { data: sky, info } = await sharp(
    path.join(__dirname, "../public/landscape/meadow-8k.webp"),
  )
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const grass = await sharp(
    path.join(__dirname, "../public/landscape/grass_ground.jpg"),
  )
    .resize(1024, 1024)
    .greyscale()
    .raw()
    .toBuffer();
  const mean = grass.reduce((s, x) => s + x, 0) / grass.length;
  const frames =
    process.argv.length > 2
      ? process.argv.slice(2).map(Number)
      : Array.from({ length: 120 }, (_, i) => i);
  for (const frame of frames) {
    const pass = render(frame);
    const {
      depth,
      camera: { width: w, height: h, cx, cy, cz, rx, ry, pitch, level, focal },
    } = pass;
    const rgba = landscape(pass);
    const overlay = await sharp(rgba, {
      raw: { width: w * 2, height: h * 2, channels: 4 },
    })
      .resize(w, h, { kernel: "lanczos2" })
      .raw()
      .toBuffer();
    const raw = { width: w, height: h, channels: 3 };
    const source = "view-" + String(frame).padStart(3, "0") + ".png";
    const read = (sub) =>
      sharp(path.join(base, sub, source))
        .removeAlpha()
        .raw()
        .toBuffer();
    const plates = [await read("orbit-v2")];
    if (frame < 78 || frame > 104) plates.push(await read("orbit-garden"));
    for (let row = 0; row < h; row++) {
      const k = (h / 2 - row - 0.5) / focal,
        forward = level - pitch * k,
        dz = pitch + level * k;
      for (let col = 0; col < w; col++) {
        const p = row * w + col,
          j = 3 * p;
        if (!depth[p]) {
          const u = (col + 0.5 - w / 2) / focal,
            dx = rx * u + ry * forward,
            dy = ry * u - rx * forward;
          if (dz > -0.015) {
            // Original inverted 80 m environment sphere, without the shadow cards.
            const q = dx * dx + dy * dy + dz * dz,
              b = dx * cx + dy * cy + dz * (cz + 600);
            const t =
              (Math.sqrt(
                b * b + q * (8000 ** 2 - cx * cx - cy * cy - (cz + 600) ** 2),
              ) -
                b) /
              q;
            const a = Math.atan2(cy + dy * t, cx + dx * t) / (2 * Math.PI);
            const sx = ((a + 1) % 1) * info.width,
              sy =
                (Math.acos((cz + 600 + dz * t) / 8000) / Math.PI) * info.height;
            const left = Math.floor(sx),
              top = Math.floor(sy),
              fx = sx - left,
              fy = sy - top;
            const off = 3 * (top * info.width + left),
              next = 3 * (top * info.width + ((left + 1) % info.width));
            const alpha = clamp((dz + 0.015) / 0.043);
            for (let c = 0; c < 3; c++) {
              const i = off + c,
                r = next + c,
                s = 3 * info.width;
              const color =
                (1 - fy) * ((1 - fx) * sky[i] + fx * sky[r]) +
                fy * ((1 - fx) * sky[i + s] + fx * sky[r + s]);
              for (const plate of plates)
                plate[j + c] = byte(plate[j + c] * (1 - alpha) + alpha * color);
            }
          } else if (dz < -0.056) {
            const t = (-15 - cz) / dz,
              x = (cx + dx * t) / 100,
              z = (cy + dy * t) / 100;
            const fine =
              grass[
                (Math.floor(z * 175) & 1023) * 1024 +
                  (Math.floor(x * 175) & 1023)
              ] - mean;
            const coarse =
              grass[
                (Math.floor(x * 47) & 1023) * 1024 + (Math.floor(z * 47) & 1023)
              ] - mean;
            const shadowing =
              Math.abs(z) < 20 && Math.abs(x) < 20
                ? shade[
                    (1024 + Math.floor(z * 50)) * 2048 +
                      1024 +
                      Math.floor(x * 50)
                  ]
                : 1;
            const strength = clamp((-dz - 0.076) / 0.12);
            const factor =
              1 -
              strength +
              strength * shadowing * (1 + 0.0035 * fine + 0.0029 * coarse);
            const boundary = Math.max(Math.abs(x), Math.abs(z));
            const distant =
              clamp((boundary - 17) / 4) * clamp((32.5 - boundary) * 2);
            const meadow = 1 + 0.003 * fine + 0.004 * coarse;
            for (const plate of plates) {
              plate[j] = byte(
                plate[j] * factor * (1 - strength * 0.08) * (1 - distant) +
                  distant * meadow * 76,
              );
              plate[j + 1] = byte(
                plate[j + 1] * factor * (1 + strength * 0.085) * (1 - distant) +
                  distant * meadow * 97,
              );
              plate[j + 2] = byte(
                plate[j + 2] * factor * (1 - strength * 0.21) * (1 - distant) +
                  distant * meadow * 48,
              );
            }
          }
        }
        const alpha = overlay[4 * p + 3] / 255;
        if (alpha)
          for (const plate of plates)
            for (let c = 0; c < 3; c++)
              plate[j + c] = byte(
                (1 - alpha) * plate[j + c] + alpha * overlay[4 * p + c],
              );
      }
    }
    await Promise.all([
      ...plates.map((data, i) =>
        sharp(data, { raw })
          .webp({ quality: 88 })
          .toFile(path.join(dir, (i ? "garden" : "") + frame + ".webp")),
      ),
      sharp(plates[0], { raw })
        .resize(720)
        .webp({ quality: 80 })
        .toFile(path.join(dir, "s" + frame + ".webp")),
    ]);
    console.log(frame);
  }
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
