// Bake the actual configurator geometry in centimetres for the Unreal renderer.
const fs = require("node:fs"),
  path = require("node:path"),
  ts = require("typescript"),
  T = require("three");
const sharp = require(
  require.resolve("sharp", { paths: [require.resolve("next")] }),
);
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
const { models, buildModel } = require("../app/architecture.ts");
const { loungers, landscape } = require("../app/orbitGarden.ts");
const scene = new T.Scene(),
  oak = new T.Texture(),
  grain = new T.Texture();
function insert(parent, geo, mat, p) {
  let mesh = new T.Mesh(geo, mat);
  mesh.position.set(...p);
  parent.add(mesh);
  return mesh;
}
function group(x, z, angle = 0) {
  const g = new T.Group();
  scene.add(g);
  g.position.set(x, 0, z);
  g.rotation.y = (angle * Math.PI) / 180;
  return g;
}
function box(mat, size, p, parent = scene) {
  // Cut away the opaque browser-only backing plates behind the glazing.
  if (
    mat === tools.frames &&
    size[2] === 0.1 &&
    size[0] > 0.4 &&
    size[1] > 0.4
  ) {
    for (const s of [-1, 1]) {
      box(
        mat,
        [0.07, size[1], 0.1],
        [p[0] + (s * (size[0] - 0.07)) / 2, p[1], p[2]],
        parent,
      );
      box(
        mat,
        [size[0], 0.07, 0.1],
        [p[0], p[1] + (s * (size[1] - 0.07)) / 2, p[2]],
        parent,
      );
    }
    return;
  }
  return insert(parent, new T.BoxGeometry(...size), mat, p);
}
const tools = { box, group, insert, texture: () => new T.Texture() };
for (const [name, color] of Object.entries({
  plaster: 0xe9e6de,
  frames: 0x373638,
  entry: 0x393638,
  gutter: 0x343338,
  pane: 0x89969a,
  trim: 0x363738,
  dark: 0x222020,
  stone: 0x9b9690,
  warm: 0xc3b7ab,
  silver: 0xbebab5,
  roof: 0x47474a,
  deck: 0xacc7ce,
  grass: 0x99a442,
  sky: 0xffffff,
})) {
  tools[name] = new T.MeshStandardMaterial({ color, name });
}
const m = models["master-120"];
buildModel(m, tools)("seam", false);
const terrace = group(...m.deck),
  ao = new T.MeshBasicMaterial();
loungers(terrace, tools.deck, oak, grain, ao);
let seed = 807;
landscape(
  scene,
  terrace,
  () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296,
  () => new T.Mesh(),
  grain,
  {
    halfW: m.w / 2,
    halfD: m.d / 2,
    door: m.door,
    plotScale: 1.41,
    slug: "master-120",
  },
);

const globe = insert(
  scene,
  new T.SphereGeometry(80, 96, 64),
  tools.sky,
  [0, -6, 0],
);
globe.scale.x = -1;
// Interior floor, partitions, sheer curtains, sofa and timber dining table.
box(tools.warm, [16.2, 0.09, 8.35], [0, -0.04, 0]);
box(tools.plaster, [0.16, 3.08, 8.25], [2, 1.54, 0]);
for (let i = 0; i < 42; i++)
  if (i < 7 || i > 32)
    box(
      tools.plaster,
      [0.075, 2.52, 0.038],
      [7.94 + 0.04 * Math.sin(i * 1.52), 1.26, -0.04 - i * 0.061],
      scene,
    );
for (const x of [6.9, 5.1, 0.65, -2.36, -5.23])
  box(tools.stone, [1.26, 2.54, 0.06], [x, 1.27, -4.05]);
box(tools.warm, [2.1, 0.09, 1.1], [5, 0.77, -1.8]);
const {
  RoundedBoxGeometry,
} = require("three/addons/geometries/RoundedBoxGeometry.js");
const upholstery = new T.MeshStandardMaterial({ color: 0xbdb6a6 });
const charcoal = new T.MeshStandardMaterial({ color: 0x363830 });
function cushion(size, pos, mat = upholstery) {
  return insert(scene, new RoundedBoxGeometry(...size, 3, 0.072), mat, pos);
}
box(tools.stone, [3.65, 0.022, 2.4], [5, 0.025, 0.11]);
cushion([3, 0.27, 1.05], [5, 0.24, 0.41]);
for (const x of [4, 5, 6]) {
  cushion([0.989, 0.18, 0.87], [x, 0.44, 0.32]);
  cushion([0.993, 0.63, 0.24], [x, 0.63, 0.81]).rotation.x = 0.095;
}
for (const x of [3.41, 6.59]) cushion([0.21, 0.56, 1.04], [x, 0.407, 0.41]);
cushion([0.6, 0.5, 0.24], [6, 0.715, 0.49], charcoal).rotation.z = 0.22;
cushion([0.52, 0.47, 0.21], [5.65, 0.66, 0.42], tools.stone).rotation.z = -0.42;
insert(
  scene,
  new T.CylinderGeometry(0.52, 0.52, 0.06, 48),
  tools.warm,
  [5.45, 0.38, -0.72],
);
insert(
  scene,
  new T.CylinderGeometry(0.175, 0.22, 0.33, 36),
  charcoal,
  [5.45, 0.19, -0.72],
);
for (let i = 0; i < 18; i++)
  box(tools.warm, [0.05, 2.82, 0.05], [2.12, 1.41, 0.7 - 0.085 * i]);
for (const dx of [-0.9, 0.9])
  for (const dz of [-0.41, 0.41])
    box(charcoal, [0.06, 0.74, 0.06], [5 + dx, 0.37, -1.8 + dz]);
insert(
  scene,
  new T.CylinderGeometry(0.008, 0.008, 2.25, 8),
  charcoal,
  [5, 3.04, -1.8],
);
insert(
  scene,
  new T.CylinderGeometry(0.14, 0.41, 0.25, 32, 1, true),
  charcoal,
  [5, 1.85, -1.8],
);
// Mottled grass is kept out of the web bundle.
const patch = new T.PlaneGeometry(65, 65, 255, 255);
patch.rotateX(-Math.PI / 2);
const lawnColor = [];
for (let i = 0; i < patch.attributes.position.count; i++) {
  const x = patch.attributes.position.getX(i),
    z = patch.attributes.position.getZ(i);
  const c = tools.grass.color
    .clone()
    .multiplyScalar(
      1.05 +
        0.19 * Math.sin(x * 1.94 + z * 0.55) +
        0.13 * Math.sin(z * 1.15 + x * 0.89) +
        0.25 * Math.sin(x * 24 + z * 28),
    );
  lawnColor.push(c.r, c.g, c.b);
}
patch.setAttribute("color", new T.Float32BufferAttribute(lawnColor, 3));
insert(scene, patch, tools.grass, [0, -0.15, 0]);
// Close the left-hand rake, keeping the fixed triangular light open.
const cheek = new T.BufferGeometry();
cheek.setAttribute(
  "position",
  new T.Float32BufferAttribute(
    [8.31, 3.13, 0.895, 8.31, 4.44, 0.895, 8.31, 3.13, 2.724],
    3,
  ),
);
cheek.computeVertexNormals();
insert(scene, cheek, tools.plaster, [0, 0, 0]);
const noDeck = process.argv.includes("--no-deck");
if (noDeck) terrace.visible = false;
scene.updateMatrixWorld(true);
const parts = {};
function emit(mesh, world) {
  const mat = mesh.material;
  if (mat === ao) return;
  const g = mesh.geometry,
    { position: p, normal: n, uv, color } = g.attributes;
  if (!p.count) return;
  // The web viewer simulates glass over a solid gable. Leave a real opening here.
  if (
    mat === tools.plaster &&
    p.count === 3 &&
    world.elements[12] > 8.3 &&
    Math.max(...p.array) > 6.2
  )
    return;
  let key = mat.name || "diffuse";
  if (["trim", "gutter", "silver", "frames", "roof"].includes(key))
    key = "Metal";
  else if (key === "deck" || mat.map === oak || key === "warm") key = "Timber";
  else if (!["pane", "sky", "grass", "plaster"].includes(key)) key = "diffuse";
  const part = (parts[key] ??= { verts: [], tri: [] });
  const off = part.verts.length / 11,
    v = new T.Vector3(),
    normal = new T.Vector3(),
    N = new T.Matrix3().getNormalMatrix(world);
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).applyMatrix4(world);
    normal.fromBufferAttribute(n, i).applyNormalMatrix(N);
    let a = uv?.getX(i) ?? 0,
      b = 1 - (uv?.getY(i) ?? 0);
    if (key === "grass") {
      a = v.x / 4;
      b = v.z / 4;
    }
    if (key === "plaster") {
      a = (Math.abs(normal.x) > 0.7 ? v.z : v.x) * 0.5;
      b = v.y * 0.5;
    }
    let c =
      mat.map === oak && mat !== tools.deck ? tools.warm.color : mat.color;
    if (color) c = new T.Color().fromBufferAttribute(color, i);
    part.verts.push(
      100 * v.x,
      100 * v.z,
      100 * v.y,
      normal.x,
      normal.z,
      normal.y,
      a,
      b,
      c.r,
      c.g,
      c.b,
    );
  }
  for (let i = 0; i < (g.index?.count ?? p.count); i++)
    part.tri.push(off + (g.index?.getX(i) ?? i));
}
scene.traverseVisible((mesh) => {
  if (!mesh.isMesh) return;
  if (mesh.isInstancedMesh) {
    if (mesh.count > 200) mesh.material.color.setHex(0x56722c);
    const transform = new T.Matrix4();
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, transform);
      const pos = new T.Vector3().setFromMatrixPosition(transform);
      if (mesh.count > 200 ? pos.x > 0 && pos.z < 3 : pos.x < 0 || pos.z > 6)
        emit(mesh, transform.premultiply(mesh.matrixWorld));
    }
  } else emit(mesh, mesh.matrixWorld);
});
const out = path.join(__dirname, "Temp", noDeck ? "no-deck" : "");
fs.mkdirSync(out, { recursive: true });
for (const [key, p] of Object.entries(parts)) {
  console.log(key, p.verts.length / 11, p.tri.length / 3);
  fs.writeFileSync(
    path.join(out, key + ".vertices"),
    Buffer.from(Float32Array.from(p.verts).buffer),
  );
  fs.writeFileSync(
    path.join(out, key + ".indices"),
    Buffer.from(Uint32Array.from(p.tri).buffer),
  );
}
if (!noDeck)
  sharp(path.join(__dirname, "../public/landscape/meadow-8k.webp"))
    .png()
    .toFile(path.join(out, "Meadow.png"))
    .catch((e) => {
      console.error(e);
      process.exitCode = 1;
    });
