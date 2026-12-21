import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

type Point = [number, number, number];
const tau = 2 * Math.PI;
function mesh(
  group: T.Object3D,
  geometry: T.BufferGeometry,
  material: T.Material,
  position: Point,
) {
  const part = new T.Mesh(geometry, material);
  part.position.set(...position);
  part.castShadow = part.receiveShadow = true;
  group.add(part);
  return part;
}
function block(
  parent: T.Group,
  mat: T.Material,
  dim: Point,
  pos: Point,
  edge = 0.008,
) {
  return mesh(parent, new RoundedBoxGeometry(...dim, 2, edge), mat, pos);
}
function surface(color: string, map?: T.Texture) {
  return new T.MeshStandardMaterial({
    color,
    map: map ?? null,
    roughness: 0.79,
  });
}

export function loungers(
  terrace: T.Group,
  deck: T.MeshStandardMaterial,
  oak: T.Texture,
  grain: T.Texture,
  ao: T.Material,
) {
  const wood = surface("#ffffff", oak);
  wood.color.setRGB(3.2, 4.5, 5.5);
  const dark = surface("#39362e");
  const fabric = surface("#eee6d4", grain);
  fabric.bumpMap = grain;
  fabric.bumpScale = 0.009;
  const seam = surface("#c6baa2");
  const pillow = surface("#66704a", grain);
  const frame = surface("#49463f");
  frame.metalness = 0.38;
  const paving = surface("#c1b6a1", grain);
  const length = 4.62,
    width = 6.9;
  deck.map = oak;
  deck.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <map_fragment>",
      `
       vec3 timber = texture2D(map,vMapUv).rgb;
       diffuseColor.rgb *= (.33+1.74*sqrt(timber.r))*vec3(1.,.96,.94);
       diffuseColor.rgb *= .59+.41*smoothstep(.0,.13,abs(fract(vMapUv.x*8.+.5)-.5));
    `,
    );
  };
  mesh(terrace, new T.BoxGeometry(length - 0.08, 0.09, width - 0.08), dark, [
    length / 2,
    -0.085,
    0,
  ]);
  const board = new RoundedBoxGeometry(0.147, 0.044, width, 1, 0.004);
  for (let i = 0; i < 30; i++) {
    const plank = board.clone();
    const tex = plank.getAttribute("uv");
    for (let j = 0; j < tex.count; j++)
      tex.setXY(
        j,
        (tex.getX(j) + (i % 8)) / 8,
        tex.getY(j) * 2 + ((i * 1.73) % 1),
      );
    mesh(terrace, plank, deck, [((i + 0.5) * length) / 30, -0.024, 0]);
  }
  board.dispose();
  for (const z of [-1, 1])
    block(
      terrace,
      deck,
      [length, 0.112, 0.032],
      [length / 2, -0.062, (z * width) / 2],
    );
  block(terrace, deck, [0.035, 0.112, width], [length, -0.062, 0]);
  block(
    terrace,
    paving,
    [0.39, 0.068, width - 0.08],
    [length + 0.19, -0.107, 0],
  );
  function contact(x: number, z: number, w: number, d: number) {
    const patch = mesh(terrace, new T.PlaneGeometry(w, d), ao, [x, 0.005, z]);
    patch.rotation.x = -Math.PI / 2;
    patch.castShadow = false;
    patch.renderOrder = 2;
  }
  contact(0.83, 1.87, 2.1, 2.1);
  contact(0.58, -3.04, 1.17, 1.17);
  contact(0.045, 0, 1.4, width * 1.65);
  for (const z of [-0.97, 0.97]) {
    const seat = new T.Group();
    seat.position.set(2.94, 0, z);
    terrace.add(seat);
    contact(2.94, z, 3.8, 1.66);
    // Two recessed supports and an adjustable timber frame.
    for (const x of [-0.77, 0.77]) {
      block(seat, frame, [0.063, 0.045, 0.776], [x, 0.026, 0]);
      for (const side of [-1, 1]) {
        block(seat, frame, [0.061, 0.274, 0.056], [x, 0.144, side * 0.36]);
        contact(2.94 + x, z + side * 0.36, 0.39, 0.39);
      }
    }
    for (const sign of [-1, 1]) {
      block(seat, wood, [2.13, 0.113, 0.063], [0, 0.297, sign * 0.402]);
      const pin = mesh(
        seat,
        new T.CylinderGeometry(0.022, 0.022, 0.018, 12),
        frame,
        [-0.3, 0.302, sign * 0.435],
      );
      pin.rotation.x = Math.PI / 2;
    }
    for (let i = 0; i < 14; i++)
      block(seat, wood, [0.129, 0.048, 0.8], [-0.986 + i * 0.151, 0.289, 0]);
    block(seat, wood, [0.063, 0.111, 0.82], [1.032, 0.297, 0]);
    const back = new T.Group();
    back.position.set(-0.293, 0.35, 0);
    back.rotation.z = -0.66;
    seat.add(back);
    for (const sign of [-1, 1]) {
      block(back, wood, [0.84, 0.045, 0.036], [-0.42, -0.017, sign * 0.365]);
      block(
        seat,
        frame,
        [0.029, 0.405, 0.032],
        [-0.796, 0.501, 0.34 * sign],
      ).rotation.z = -0.92;
    }
    for (const [parent, x, len] of [
      [seat, 0.395, 1.361],
      [back, -0.42, 0.84],
    ] as const) {
      const cy = parent === seat ? 0.424 : 0.079;
      block(parent, fabric, [len, 0.151, 0.805], [x, cy, 0], 0.059);
      for (const side of [-1, 1]) {
        block(
          parent,
          seam,
          [len - 0.078, 0.009, 0.009],
          [x, cy + 0.025, side * 0.401],
          0.004,
        );
      }
    }
    block(back, pillow, [0.266, 0.132, 0.655], [-0.626, 0.204, 0], 0.065);
    block(back, pillow, [0.064, 0.21, 0.808], [-0.626, 0.065, 0], 0.026);
  }
  contact(2.61, 0, 1.18, 1.18);
  const table = new T.Group();
  terrace.add(table);
  table.position.x = 2.61;
  mesh(
    table,
    new T.CylinderGeometry(0.25, 0.213, 0.416, 48),
    frame,
    [0, 0.212, 0],
  );
  for (let i = 0; i < 32; i++) {
    const t = (i * tau) / 32;
    const slat = mesh(
      table,
      new T.CylinderGeometry(0.017, 0.014, 0.421, 6),
      wood,
      [0.237 * Math.cos(t), 0.21, 0.237 * Math.sin(t)],
    );
    slat.quaternion.setFromUnitVectors(
      new T.Vector3(0, 1, 0),
      new T.Vector3(0.09 * Math.cos(t), 1, 0.09 * Math.sin(t)).normalize(),
    );
  }
  mesh(
    table,
    new T.CylinderGeometry(0.344, 0.341, 0.036, 64),
    paving,
    [0, 0.436, 0],
  );
  const book = surface("#d2b88e");
  block(
    table,
    book,
    [0.207, 0.024, 0.153],
    [0.084, 0.466, 0.042],
    0.003,
  ).rotation.y = 0.26;
  block(
    table,
    fabric,
    [0.189, 0.016, 0.138],
    [0.079, 0.485, 0.053],
    0.002,
  ).rotation.y = 0.15;
  for (const z of [-0.115, 0.067]) {
    mesh(table, new T.CylinderGeometry(0.042, 0.036, 0.078, 24), fabric, [
      -0.132,
      0.495,
      z,
    ]);
    mesh(table, new T.CylinderGeometry(0.037, 0.037, 0.002, 24), dark, [
      -0.132,
      0.535,
      z,
    ]);
    mesh(table, new T.TorusGeometry(0.022, 0.005, 7, 18), fabric, [
      -0.179,
      0.501,
      z,
    ]);
  }
}

type Shadow = (x: number, z: number, w: number, d: number) => T.Mesh;

// Leaves and flower heads share a vertex-coloured mesh per planting zone.
// Bent ribbons keep their silhouettes from all azimuths, including low viewpoints.
export function foliage(parent: T.Object3D, rand: () => number) {
  const vertices: number[] = [],
    colors: number[] = [],
    indices: number[] = [];
  const tint = new T.Color();
  function leaf(
    x: number,
    y: number,
    z: number,
    a: number,
    r: number,
    h: number,
    w: number,
    bend: number,
    color: number,
    light: number,
  ) {
    const u = Math.cos(a),
      v = Math.sin(a);
    const i = vertices.length / 3,
      dx = v * w,
      dz = -u * w;
    const mx = x + u * r * 0.43,
      mz = z + v * r * 0.43,
      my = y + h * 0.56 + bend;
    vertices.push(
      x,
      y,
      z,
      mx + dx,
      my,
      mz + dz,
      mx - dx,
      my,
      mz - dz,
      x + r * u,
      y + h,
      z + r * v,
    );
    indices.push(i, i + 1, i + 2, i + 1, i + 3, i + 2);
    tint.setHex(color).multiplyScalar(light);
    for (const k of [0.28, 0.96, 0.78, 1.29])
      colors.push(tint.r * k, tint.g * k, tint.b * k);
  }
  function bush(
    x: number,
    y: number,
    z: number,
    r: number,
    h: number,
    conifer = false,
    n = conifer ? 1950 : 660,
  ) {
    for (let j = 0; j < n; j++) {
      const angle = rand() * tau,
        t = rand(),
        v = conifer ? t : Math.sqrt(t);
      const section = conifer ? Math.pow(1 - v, 0.68) : Math.sqrt(1 - v * v);
      const radius = section * r * (0.4 + 0.62 * Math.sqrt(rand()));
      const dx = x + radius * Math.cos(angle),
        dz = z + radius * Math.sin(angle);
      const shade =
        (0.48 + v * 0.45 + 0.37 * rand()) * (0.53 + (0.47 * radius) / r);
      const color = conifer
        ? [0x273c17, 0x59712b, 0x779341, 0x334a1c][j % 4]
        : [0x536a20, 0x73962d, 0x3c5a17, 0x91a737][j % 4];
      leaf(
        dx,
        y + h * v,
        dz,
        angle + rand() * 2 - 1,
        0.04 + 0.07 * rand(),
        0.04 + rand() * (conifer ? 0.19 : 0.058),
        n < 600 ? 0.077 : conifer ? 0.035 : 0.038,
        0.015,
        color,
        shade,
      );
    }
  }
  function clump(x: number, z: number, h: number, kind: number) {
    const flower = kind === 1 || kind === 2;
    for (let j = 0; j < (flower ? 110 : 135); j++) {
      const a = rand() * tau,
        f = Math.sqrt(rand()),
        r = h * f * 0.67;
      const p = x + 0.37 * r * Math.cos(a),
        q = z + 0.37 * r * Math.sin(a);
      const rise = h * (0.84 + 0.39 * rand() - 0.69 * f * f);
      if (flower && j % 3 === 0) {
        const bloom = rise + 0.12;
        leaf(p, -0.13, q, a, r * 0.73, bloom, 0.007, 0, 0x63833a, 0.91);
        const xx = p + 0.73 * r * Math.cos(a),
          zz = q + 0.73 * r * Math.sin(a);
        for (let l = 0; l < 6; l++) {
          const white = kind === 2;
          leaf(
            xx,
            bloom - 0.141,
            zz,
            l * 1.047,
            white ? 0.046 : 0.022,
            white ? rand() * 0.05 : 0.078 + 0.084 * rand(),
            white ? 0.024 : 0.014,
            0.012,
            white ? 0xfff6df : [0x9373b9, 0xc0a1e2, 0x745398][l % 3],
            0.66 + 0.6 * rand(),
          );
        }
      } else {
        leaf(
          p,
          -0.131,
          q,
          a,
          r,
          rise,
          flower ? 0.023 : 0.012,
          0.058 + h * 0.11 * f,
          flower ? 0x748348 : [0x8b9b48, 0xb4bd71, 0x536a24, 0xb1a660][j % 4],
          0.64 + rand() * 0.57,
        );
      }
    }
  }
  function featherGrass(x: number, z: number, h: number) {
    for (let i = 0; i < 80; i++) {
      const a = rand() * tau,
        f = Math.sqrt(rand()),
        r = f * 0.51;
      const rise = h * (0.59 + 0.47 * rand() - 0.44 * f);
      const px = x + 0.37 * r * Math.cos(a),
        pz = z + 0.37 * r * Math.sin(a);
      leaf(
        px,
        -0.13,
        pz,
        a,
        r,
        rise,
        0.013,
        h * 0.27,
        i % 2 ? 0xb9a86d : 0x7d8b42,
        0.95,
      );
      if (i % 4 !== 0) continue;
      const top = h * (0.68 + rand() * 0.41),
        drift = r * 0.59;
      leaf(px, -0.13, pz, a, drift, top, 0.005, 0, 0xb7a260, 1);
      const headX = px + drift * Math.cos(a),
        headZ = pz + drift * Math.sin(a);
      for (let j = 0; j < 8; j++) {
        leaf(
          headX,
          top - 0.134,
          headZ,
          a + (rand() - 0.5) * 1.25,
          drift * 0.64 + 0.027,
          0.09 + rand() * 0.24,
          0.012,
          0.02,
          0xffe6af,
          0.94 + rand() * 0.47,
        );
      }
    }
  }
  function finish() {
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
    geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    const material = new T.MeshLambertMaterial({
      side: T.DoubleSide,
      vertexColors: true,
    });
    const leaves = mesh(parent, geo, material, [0, 0, 0]);
    leaves.material.shadowSide = T.DoubleSide;
    return leaves;
  }
  return { bush, clump, featherGrass, finish };
}

export function landscape(
  scene: T.Scene,
  terrace: T.Group,
  rand: () => number,
  shadow: Shadow,
  grain: T.Texture,
  lot: {
    halfW: number;
    halfD: number;
    door: number;
    plotScale: number;
    slug: string;
  },
) {
  const { halfW: w, halfD: d, door, plotScale, slug } = lot;
  const { x: tx, z: tz } = terrace.position;
  const rear = terrace.rotation.y !== 0;
  const plants = foliage(scene, rand);
  const pots = foliage(terrace, rand);
  const ceramic = surface("#bdb9ac", grain),
    soil = surface("#47331d", grain);
  function planter(x: number, z: number, r: number, h: number) {
    const pot = new T.LatheGeometry(
      [
        new T.Vector2(0.03, 0),
        new T.Vector2(r * 0.74, 0),
        new T.Vector2(r * 0.93, 0.091),
        new T.Vector2(r, 0.319),
        new T.Vector2(r - 0.006, 0.33),
        new T.Vector2(r - 0.035, 0.33),
        new T.Vector2(r - 0.038, 0.269),
      ],
      48,
    );
    mesh(terrace, pot, ceramic, [x, 0, z]);
    mesh(
      terrace,
      new T.CylinderGeometry(r - 0.033, r - 0.028, 0.019, 44),
      soil,
      [x, 0.29, z],
    );
    pots.bush(x, 0.29, z, r * 0.73, h, true);
    for (let i = 0; i < 6; i++)
      pots.bush(
        x + Math.sin(i * 1.047) * r * 0.58,
        0.29,
        z + Math.cos(i * 1.047) * r * 0.58,
        r * 0.29,
        0.16,
      );
  }
  planter(0.83, 1.87, 0.64, 1.69);
  planter(0.58, -3.04, 0.345, 1.38);
  pots.finish();
  function bed(x: number, z: number, w: number, d: number, n: number) {
    const pad = mesh(scene, new T.BoxGeometry(w, 0.025, d), soil, [
      x,
      -0.151,
      z,
    ]);
    pad.castShadow = false;
    const horizontal = w > d;
    const edge = mesh(
      scene,
      new T.BoxGeometry(w + 0.115, 0.05, d + 0.115),
      ceramic,
      [x, -0.168, z],
    );
    edge.castShadow = false;
    shadow(x, z, w + 1.6, d + 1.6);
    for (let i = 0; i < n; i++) {
      const along = (i + 0.5) / n - 0.5;
      const px = x + (horizontal ? along * w : (rand() - 0.5) * w * 0.77);
      const pz = z + (horizontal ? (rand() - 0.5) * d * 0.77 : along * d);
      const size = 0.33 + rand() * 0.38;
      if (i % 12 === 1)
        plants.bush(px, -0.14, pz, 0.31 + rand() * 0.19, 0.39 + 0.32 * rand());
      else if (i % 16 > 11) plants.featherGrass(px, pz, size * 1.45);
      else plants.clump(px, pz, size, i % 11 < 3 ? 1 : i % 11 < 6 ? 2 : 0);
      if (i % 3 === 0) shadow(px, pz, 1.84, 1.56);
    }
  }
  // Keep the entry path and the garden doors clear on each footprint.
  function border(start: number, end: number, z: number) {
    const len = end - start;
    if (len > 0.75) bed((start + end) / 2, z, len, 1.04, Math.ceil(len * 4.6));
  }
  border(-w, door - 1.18, d + 0.8);
  border(door + 1.18, w, d + 0.8);
  const leftEnd =
    slug === "prenovi-156" ? -0.46 : slug === "prenovi-180" ? -3.16 : -d;
  bed(
    -w - 0.76,
    (d + leftEnd) / 2,
    1.08,
    d - leftEnd,
    Math.ceil((d - leftEnd) * 4),
  );
  if (rear) {
    bed(w + 0.76, 0, 1.08, d * 2, Math.ceil(d * 8));
    if (slug === "prenovi-156") border(1.79, w, -d - 0.8);
    else if (slug === "prenovi-180") {
      border(-w, -1.55, -3.96);
      border(-1.55, tx - 3.6, -4.98);
    } else {
      border(-w, tx - 3.6, -d - 0.8);
      border(tx + 3.6, w, -d - 0.8);
    }
  } else border(-w, w, -d - 0.8);
  for (const side of [-1, 1]) {
    const across = side * 4;
    if (rear) bed(tx + across, tz - 2.8, 0.91, 3.8, 22);
    else bed(tx + 2.25, tz + across, 4.33, 0.91, 25);
  }
  for (const x of [door - 1.12, door + 1.12]) {
    plants.bush(x, -0.14, d + 0.75, 0.39, 1.42, true);
    shadow(x, d + 0.75, 2.6, 2.1);
  }
  plants.finish();
  // Fine, irregular blades catch highlights close to the camera. The distant lawn
  // uses only the ground texture. Avoid the paths and the deck footprint.
  const turf = new T.BufferGeometry();
  turf.setAttribute(
    "position",
    new T.Float32BufferAttribute(
      [-0.011, 0, 0, 0.011, 0, 0, 0.014, 1, 0.021],
      3,
    ),
  );
  turf.computeVertexNormals();
  const blades = new T.InstancedMesh(
    turf,
    new T.MeshLambertMaterial({ side: T.DoubleSide }),
    42000,
  );
  const point = new T.Object3D();
  const tint = new T.Color();
  let count = 0;
  for (let i = 0; i < 42000; i++) {
    const x = (rand() - 0.5) * 27 * plotScale,
      z = (rand() - 0.5) * 26 * plotScale;
    const distance = rear ? tz - z : x - tx;
    const across = rear ? x - tx : z - tz;
    if (
      (Math.abs(x) < w + 1.34 && Math.abs(z) < d + 1.35) ||
      (distance > 0 && distance < 5.12 && Math.abs(across) < 4.55) ||
      (z > 0 && Math.abs(x - door) < 0.77)
    )
      continue;
    point.rotation.y = rand() * tau;
    point.position.set(x, -0.155, z);
    point.scale.set(0.42 + rand() * 0.35, 0.02 + rand() * 0.035, 0.8);
    point.updateMatrix();
    blades.setMatrixAt(count, point.matrix);
    blades.setColorAt(
      count++,
      tint.setHex([0x65772c, 0x829137, 0x96a349, 0x576522][i % 4]),
    );
  }
  blades.count = count;
  blades.receiveShadow = true;
  scene.add(blades);
  // A repeated bank of actual foliage breaks up the distant fence line.
  const row = foliage(scene, rand);
  for (let i = 0; i < 10; i++)
    row.bush(
      i * 0.65 - 2.95,
      -0.15,
      0,
      0.58 + rand() * 0.22,
      0.79 + 0.52 * rand(),
      true,
      360,
    );
  const hedge = row.finish();
  scene.remove(hedge);
  const boundary = new T.InstancedMesh(hedge.geometry, hedge.material, 24);
  const marker = new T.Object3D();
  let n = 0;
  for (let i = 0; i < 4; i++) {
    const angle = (i * Math.PI) / 2;
    for (let k = 0; k < 6; k++) {
      const off = (k - 2.5) * 4.52 * plotScale;
      if (i === 0 && k === (door < 0 ? 2 : 3)) continue;
      const across = (i % 2 === 0 ? 12.94 : 13.42) * plotScale + rand() * 0.15;
      marker.position.set(
        off * Math.cos(angle) + across * Math.sin(angle),
        -0.03,
        across * Math.cos(angle) - off * Math.sin(angle),
      );
      marker.rotation.y = angle + (k % 2 ? Math.PI : 0);
      marker.scale.set(0.74 * plotScale, 1 + rand() * 0.57, 1.16);
      marker.updateMatrix();
      boundary.setMatrixAt(n++, marker.matrix);
    }
  }
  boundary.count = n;
  // Do not let plants at the near edge of the lot obscure the orbit camera.
  hedge.material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <opaque_fragment>",
      "if(length(vViewPosition) < 9.) discard;\n#include <opaque_fragment>",
    );
  };
  scene.add(boundary);
}
