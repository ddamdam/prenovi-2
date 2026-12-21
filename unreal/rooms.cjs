// Bake plan-based buffers, keeping the interactive and ray-traced cameras in sync.
const fs = require("node:fs"),
  path = require("node:path"),
  ts = require("typescript"),
  T = require("three");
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
const { interior } = require("../app/tour/interior.ts");
const { rooms, X, Z, eyeHeight } = require("../app/tour/plan.ts");
const plan = process.argv.includes("--plan");
const out = path.join(__dirname, "Temp", "tour", plan ? "plan" : "");
fs.mkdirSync(out, { recursive: true });
const scene = new T.Scene();
const model = interior(scene, () => {});
if (plan) {
  model.roof.visible = false;
  model.cutaways.visible = true;
  model.cutaways.position.y = 2.8 - 1.344;
  // Continuous cut through the outer perimeter above the window lintels.
  const edge = new T.MeshStandardMaterial({ color: "#0c0906" });
  for (const [x, z, width, depth] of [
    [737.25, 300, 1164.5, 44],
    [1744.25, 306, 849.5, 56],
    [1162, 1311, 2014, 44],
    [2141, 806, 58, 1055],
  ]) {
    const header = new T.Mesh(
      new T.BoxGeometry(width / 121.26, 0.012, depth / 121.26),
      edge,
    );
    header.position.set(X(x), 2.809, Z(z));
    scene.add(header);
  }
}
const parts = {};
function emit(object, world) {
  const mat = object.material;
  if (mat.isMeshBasicMaterial && mat.map) return;
  const name = mat.map?.name;
  let key = mat.name || "Shell",
    color = mat.color.clone();
  if (name === "oak-120.jpg") {
    key = "Wood";
    color = color.r > 1 ? new T.Color("#ccb69c") : new T.Color("#885f45");
  } else if (name === "parquet") {
    key = "Floor";
    color.setHex(0x957860);
  } else if (name === "grass_ground.jpg") key = "Grass";
  else if (name === "white_stucco_02_diff_1k.jpg") {
    color.setHex(0xe4ded5);
  } else if (mat.isMeshBasicMaterial && plan) {
    key = "Shell";
    color.setHex(0x0c0906);
  } else if (mat.isMeshBasicMaterial) key = "Glow";
  else if (
    mat.name === "Mirror" ||
    mat.name === "Glaze" ||
    mat.name === "Travertine"
  )
    key = mat.name;
  else if (mat.metalness > 0.1) key = "Metal";
  else if (mat.transparent && !mat.name) {
    if (object.geometry.type === "ExtrudeGeometry") return;
    key = "Glass";
  } else if (name === "fabric" && mat.roughness > 0.5) {
    key = "Linen";
    color.multiplyScalar(0.84);
  } else if (mat.roughness < 0.5) key = "Stone";
  const g = object.geometry,
    { position: p, normal: n, uv } = g.attributes;
  const part = (parts[key] ??= { verts: [], tri: [] });
  const off = part.verts.length / 11,
    v = new T.Vector3(),
    normal = new T.Vector3(),
    N = new T.Matrix3().getNormalMatrix(world);
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).applyMatrix4(world);
    normal.fromBufferAttribute(n, i).applyNormalMatrix(N);
    let a = uv.getX(i),
      b = 1 - uv.getY(i);
    if (key === "Wood") {
      a = (Math.abs(normal.x) > 0.7 ? v.z : v.x) * 0.69;
      b = (Math.abs(normal.y) > 0.7 ? v.z : v.y) * 0.65;
    }
    if (key === "Grass") {
      a = v.x / 3;
      b = v.z / 3;
    }
    part.verts.push(
      v.x * 100,
      v.z * 100,
      v.y * 100,
      normal.x,
      normal.z,
      normal.y,
      a,
      b,
      color.r,
      color.g,
      color.b,
    );
  }
  for (let i = 0; i < (g.index?.count ?? p.count); i++)
    part.tri.push(off + (g.index?.getX(i) ?? i));
}
scene.updateMatrixWorld(true);
scene.traverseVisible((o) => {
  if (!o.isMesh) return;
  if (!o.isInstancedMesh) return emit(o, o.matrixWorld);
  const m = new T.Matrix4();
  for (let i = 0; i < o.count; i++) {
    o.getMatrixAt(i, m);
    emit(o, m.premultiply(o.matrixWorld));
  }
});
// Individual boards, laid at 45 degrees with staggered perpendicular ends.
const plank = new T.BoxGeometry(0.719, 0.004, 0.119),
  walnut = new T.MeshStandardMaterial();
walnut.name = "Boards";
let seed = 1302;
for (let j = -80; j <= 80; j++)
  for (let k = -12; k <= 12; k++)
    for (let side = 0; side < 2; side++) {
      const a = j * 0.12 + k * 1.44 + (side ? 0.78 : 0.36),
        b = -j * 0.12 + (side ? 0.36 : 0.06);
      const x = (a - b) * Math.SQRT1_2,
        z = (a + b) * Math.SQRT1_2;
      if (Math.abs(x) > 8.06 || Math.abs(z) > 4.12) continue;
      walnut.color
        .setHex(0xdac29e)
        .multiplyScalar(
          0.73 + ((seed = (seed * 16807) % 2147483647) / 2147483647) * 0.29,
        );
      emit(
        { geometry: plank, material: walnut },
        new T.Matrix4()
          .makeRotationY(side ? Math.PI / 4 : -Math.PI / 4)
          .setPosition(x, 0, z),
      );
    }
for (const [key, p] of Object.entries(parts)) {
  console.log(key, p.verts.length / 11);
  fs.writeFileSync(
    path.join(out, key + ".vertices"),
    Buffer.from(Float32Array.from(p.verts).buffer),
  );
  fs.writeFileSync(
    path.join(out, key + ".indices"),
    Buffer.from(Uint32Array.from(p.tri).buffer),
  );
}
fs.writeFileSync(
  path.join(out, "scene.json"),
  JSON.stringify({
    parts: Object.keys(parts),
    positions: rooms.map(([, x, z], i) => [
      X(x) * 100,
      Z(z) * 100,
      eyeHeight(i) * 100,
    ]),
  }),
);
const job = path.join(__dirname, "Temp", "tour", "job.json");
// Keep custom partial jobs until the operator explicitly switches targets.
if (plan || process.argv.includes("--rooms") || !fs.existsSync(job))
  fs.writeFileSync(
    job,
    JSON.stringify(
      plan
        ? {
            folder: "v13-top",
            plan: true,
            size: 3264,
            spp: 104,
            rooms: [2],
            faces: [0],
            dayZone: { size: 1020, spp: 16 },
          }
        : {
            folder: "v13-complete",
            size: 1152,
            spp: 54,
            dayZone: { size: 1408, spp: 72 },
            presets: {
              3: { size: 1536, spp: 90 },
              6: { size: 1536, spp: 80 },
              7: { size: 1536, spp: 80 },
              8: { size: 1536, spp: 82 },
              10: { size: 1536, spp: 90 },
              11: { size: 1536, spp: 82 },
            },
            rooms: rooms.map((_, i) => i),
            faces: [0, 1, 2, 3, 4, 5],
          },
    ),
  );
