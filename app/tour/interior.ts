import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { X, Z, unit, partitions } from "./plan";
import { models, terrace120 } from "../houseModels";

// Build once, batch repeated details by geometry and material for the walkthrough.
export function interior(scene: T.Scene, redraw: () => void) {
  const roof = new T.Group(),
    shell = new T.Group(),
    contents = new T.Group();
  scene.add(shell, roof, contents);
  const textures: T.Texture[] = [];
  const texture = (t: T.Texture, repeat = 1) => {
    t.colorSpace = T.SRGBColorSpace;
    t.wrapS = t.wrapT = T.RepeatWrapping;
    t.repeat.set(repeat, repeat);
    t.anisotropy = 4;
    textures.push(t);
    return t;
  };
  const photo = (file: string) => {
    const map = texture(
      typeof document === "undefined"
        ? new T.Texture()
        : new T.TextureLoader().load("/landscape/" + file, redraw),
    );
    map.name = file;
    return map;
  };
  const canvas = (draw: (c: CanvasRenderingContext2D) => void, n = 512) => {
    if (typeof document === "undefined") return texture(new T.Texture());
    const el = document.createElement("canvas");
    el.width = el.height = n;
    draw(el.getContext("2d")!);
    return texture(new T.CanvasTexture(el));
  };
  let seed = 120;
  const rand = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const weave = canvas((c) => {
    for (let i = 0; i < 512; i += 2)
      for (let j = 0; j < 512; j += 2) {
        const v = 180 + rand() * 75;
        c.fillStyle = "rgb(" + v + "," + v + "," + v + ")";
        c.fillRect(i, j, 2, 2);
      }
  });
  weave.repeat.set(3, 3);
  const planks = canvas((c) => {
    c.fillStyle = "#79593e";
    c.fillRect(0, 0, 1024, 1024);
    for (let i = 0; i < 16; i++) {
      for (let j = -1; j < 2; j++) {
        const x = i * 64,
          z = j * 768 + (i % 3) * 256;
        c.fillStyle = ["#cfa580", "#dfba92", "#d5ae85", "#d2aa84", "#d6ad87"][
          Math.floor(rand() * 5)
        ];
        c.fillRect(x + 1, z + 1, 63, 767);
        for (let k = 0; k < 280; k++) {
          c.strokeStyle = rand() < 0.52 ? "#fff1c31b" : "#492e1610";
          c.beginPath();
          const a = x + rand() * 64,
            b = z + rand() * 724;
          c.moveTo(a, b);
          c.quadraticCurveTo(a + rand() * 3 - 1.5, b + 30, a, b + rand() * 160);
          c.stroke();
        }
      }
    }
  }, 1024);
  planks.repeat.set(5.5, 2.875);
  planks.name = "parquet";
  weave.name = "fabric";
  const mat = (
    color: string,
    map?: T.Texture,
    roughness = 0.8,
    metalness = 0,
  ) =>
    new T.MeshStandardMaterial({
      color,
      map: map ?? null,
      roughness,
      metalness,
    });
  const cloth = (color: string) => {
    const m = mat(color, weave);
    m.bumpMap = weave;
    m.bumpScale = 0.003;
    return m;
  };
  const white = mat("#fffaf0"),
    wall = mat("#e4ded5"),
    oak = mat("#d7b392", photo("oak-120.jpg"), 0.48),
    nut = mat("#835841", oak.map, 0.5),
    charcoal = mat("#292923", undefined, 0.39, 0.33),
    brass = mat("#d99b58", undefined, 0.23, 0.73),
    stone = mat("#e6d9c6", undefined, 0.32),
    ceramic = mat("#fffdf6", undefined, 0.23),
    leaf = mat("#446449"),
    leaf2 = mat("#81955d"),
    linen = cloth("#efe4d4"),
    cushion = cloth("#c7a483"),
    moss = cloth("#76806b"),
    rust = cloth("#be704e");
  // Use the source wood grain as a relief map on light oak.
  const grain = oak.map!;
  grain.colorSpace = T.NoColorSpace;
  oak.color.setRGB(2.07, 2.38, 1.58);
  nut.color.setRGB(0.86, 0.82, 0.59);
  oak.bumpMap = nut.bumpMap = grain;
  oak.bumpScale = nut.bumpScale = 0.008;
  const glow = new T.MeshBasicMaterial({ color: "#fff5d5" });
  const glass = new T.MeshPhysicalMaterial({
    color: "#b8d5d4",
    transparent: true,
    opacity: 0.2,
    depthWrite: false,
    roughness: 0.08,
  });
  const cube = new T.BoxGeometry(),
    ball = new T.SphereGeometry(1, 16, 12),
    tube = new T.CylinderGeometry(1, 1, 1, 48);
  const rounded = new Map<string, T.BufferGeometry>();
  let parent = contents;
  function mesh(
    g: T.BufferGeometry,
    m: T.Material,
    x: number,
    z: number,
    y: number,
    w = 1,
    h = 1,
    d = 1,
  ) {
    const o = new T.Mesh(g, m);
    o.position.set(X(x), y, Z(z));
    o.scale.set(w, h, d);
    o.receiveShadow = true;
    o.castShadow = !m.transparent;
    parent.add(o);
    return o;
  }
  function box(
    x: number,
    z: number,
    w: number,
    d: number,
    y: number,
    h: number,
    m: T.Material,
    r = 0,
    a = 0,
  ) {
    let g: T.BufferGeometry = cube;
    if (r) {
      const key = [w, d, h, r].join();
      if (!rounded.has(key))
        rounded.set(key, new RoundedBoxGeometry(w / unit, h, d / unit, 2, r));
      g = rounded.get(key)!;
    }
    const o = mesh(
      g,
      m,
      x,
      z,
      y + h / 2,
      r ? 1 : w / unit,
      r ? 1 : h,
      r ? 1 : d / unit,
    );
    o.rotation.y = a;
    return o;
  }
  const disc = (
    x: number,
    z: number,
    r: number,
    y: number,
    h: number,
    m: T.Material,
  ) => mesh(tube, m, x, z, y + h / 2, r / unit, h, r / unit);
  const oval = (
    x: number,
    z: number,
    y: number,
    w: number,
    h: number,
    d: number,
    m: T.Material,
  ) => mesh(ball, m, x, z, y, w / unit, h, d / unit);
  const fade = canvas((c) => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, "#000d");
    g.addColorStop(0.64, "#0006");
    g.addColorStop(1, "#0000");
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);
  }, 128);
  const shade = new T.MeshBasicMaterial({
    map: fade,
    transparent: true,
    opacity: 0.58,
    depthWrite: false,
  });
  const plane = new T.PlaneGeometry();
  function shadow(x: number, z: number, w: number, d: number, y = 0.014) {
    mesh(plane, shade, x, z, y, w / unit, d / unit).rotation.x = -Math.PI / 2;
  }
  const cutaways = new T.Group();
  cutaways.visible = false;
  scene.add(cutaways);
  const cutEdge = new T.MeshBasicMaterial({ color: "#292722" });
  function solid(x: number, z: number, w: number, d: number) {
    box(x, z, w, d, 0, 2.8, wall);
    cutaways.add(box(x, z, w, d, 1.344, 0.008, cutEdge));
    box(x, z, w + 0.9, d + 0.9, 0, 0.085, white);
    for (let i = 0; i < Math.max(w, d); i += 60)
      shadow(
        x + (w > d ? i - w / 2 : 0),
        z + (w > d ? 0 : i - d / 2),
        w > d ? 160 : w + 65,
        w > d ? d + 65 : 160,
      );
  }
  function door(x: number, z: number, side = false) {
    const part = (
      offset: number,
      w: number,
      d: number,
      y: number,
      h: number,
      m: T.Material,
    ) =>
      box(
        x + (side ? 0 : offset),
        z + (side ? offset : 0),
        side ? d : w,
        side ? w : d,
        y,
        h,
        m,
      );
    for (const s of [-1, 1]) part(s * 54, 6, 20, 0, 2.15, oak);
    parent = roof;
    part(0, 114, 20, 2.12, 0.055, oak);
    part(0, 113, 14, 2.175, 0.625, wall);
    parent = shell;
  }
  function glazing(
    x: number,
    z: number,
    w: number,
    base: number,
    east = false,
  ) {
    const bar = (
      offset: number,
      width: number,
      depth: number,
      y: number,
      h: number,
      m: T.Material,
    ) =>
      box(
        x + (east ? 0 : offset),
        z + (east ? offset : 0),
        east ? depth : width,
        east ? width : depth,
        y,
        h,
        m,
      );
    if (base) bar(0, w, 44, 0, base, wall);
    bar(0, w, 10, base, 0.049, charcoal);
    const cap = east ? terrace120.doorTop : 2.45;
    for (const s of w > 180 ? [-1, 0, 1] : [-1, 1])
      bar(s * (w / 2 - 3), 6, 10, base, cap - base, charcoal);
    parent = roof;
    bar(0, w, 10, cap - 0.05, 0.05, charcoal);
    if (!east) {
      if (x > 1320 && z === 300) box(x, 306, w, 56, 2.45, 0.35, wall);
      else bar(0, w, 44, 2.45, 0.35, wall);
    }
    parent = shell;
  }
  parent = shell;
  for (const [x, z, w, d] of partitions) solid(x, z, w, d);
  for (const x of [532, 815, 1169]) door(x, 734);
  for (const x of [541, 818, 1126]) door(x, 894);
  door(1311, 1142, true);
  door(1690, 1131, true);
  solid(177, 806, 44, 1055);
  for (const [z, openings] of [
    [
      300,
      [
        [344, 562, 0.88],
        [742, 875, 0.88],
        [1084, 1218, 0.88],
        [1635, 1926, 0],
      ],
    ],
    [
      1311,
      [
        [261, 594, 0],
        [818, 891, 1.53],
        [1139, 1211, 1.53],
        [1326, 1459, -1],
        [1780, 2046, 0.97],
      ],
    ],
  ] as const) {
    let last = 199;
    for (const [a, b, y] of openings) {
      solid((a + last) / 2, z, a - last, 44);
      last = b;
      if (y >= 0) glazing((a + b) / 2, z, b - a, y);
      else {
        // Keep the 2.45 m exterior opening. A fixed panel sits above the leaf.
        const cx = (a + b) / 2;
        parent = roof;
        box(cx, z, b - a, 44, 2.45, 0.35, wall);
        parent = shell;
        box(cx, z, b - a, 15, 0, 2.45, charcoal);
        for (const x of [a + 3, b - 3])
          box(x, z - 7, 6, 9, 0, 2.45, nut, 0.003);
        box(cx, z - 7, b - a - 12, 9, 2.39, 0.06, nut, 0.003);
        box(cx, z - 8, 120, 5, 2.19, 0.196, nut, 0.004);
        box(cx, z - 7, 121, 9, 2.142, 0.045, nut, 0.002);
        box(cx, z - 9, 119, 5, 0.02, 2.116, nut, 0.004);
        box(cx, z - 8, 121, 16, 0, 0.019, charcoal, 0.002);
        for (let i = 1; i <= 4; i++)
          box(cx, z - 11.56, 118, 0.2, 0.02 + i * 0.423, 0.003, charcoal);
        for (const height of [0.89, 1.04]) {
          disc(1441, z - 12, 3.55, height - 0.007, 0.014, charcoal).rotation.x =
            Math.PI / 2;
          disc(1441, z - 13, 2.85, height - 0.006, 0.012, brass).rotation.x =
            Math.PI / 2;
        }
        box(1441, z - 13.8, 1, 1, 0.878, 0.026, charcoal, 0.002);
        box(1441, z - 16, 2.5, 6, 1.03, 0.02, brass, 0.005);
        box(1434, z - 19, 16, 2.5, 1.029, 0.022, brass, 0.008);
        for (const y of [0.22, 1.06, 1.92])
          disc(1334, z - 12, 1.3, y, 0.1, charcoal);
        box(1321, 1015, 2, 11, 1.09, 0.1, white, 0.004);
        box(1322, 1015, 2, 8, 1.104, 0.071, ceramic, 0.003);
        box(1395, 1232, 113, 84, 0.005, 0.009, cloth("#a6997d"), 0.004);
        for (let i = 0; i < 36; i++)
          box(1395, 1193 + i * 2.2, 112, 0.7, 0.014, 0.0025, linen);
      }
    }
    solid((last + 2112) / 2, z, 2112 - last, 44);
  }
  // The living room has a 12 px deeper window reveal than the bedrooms.
  solid(1477.25, 328, 315.5, 12);
  solid(2019, 328, 186, 12);
  const { span, peak, doorTop } = terrace120;
  const model = models["master-120"];
  const sill = peak - (span * (model.top - model.height)) / (model.d / 2);
  const openingWidth = span * unit;
  const start = 806 - openingWidth;
  const middle = 806 - openingWidth / 2;
  solid(2141, (278 + start) / 2, 58, start - 278);
  solid(2141, 1069.5, 58, 527);
  glazing(2141, middle, openingWidth, 0, true);
  parent = roof;
  box(733, 805, 1166, 1055, 2.8, 0.12, white);
  box(1716, 1110, 793, 449, 2.8, 0.12, white);
  // Cathedral roof above the day zone, with a glazed gable.
  for (const s of [-1, 1]) {
    const panel = box(1738, 806 + s * 266, 855, 667, 4.27, 0.14, white);
    panel.rotation.x = s * 0.613;
    for (const x of [1320, 1550, 1780, 2010, 2130])
      box(x, 806 + s * 266, 13, 667, 4.14, 0.19, oak).rotation.x = s * 0.613;
  }
  // Section in metres from the ridge. Positive u runs towards the garden
  // doors (left as seen from the dining table). Build solid reveals so the
  // renderer never has to occlude an oversized transparent triangle.
  const half = 528 / unit;
  function gable(x: number, depth: number, outline: [number, number][]) {
    const shape = new T.Shape(outline.map(([u, h]) => new T.Vector2(u, h)));
    const g = new T.ExtrudeGeometry(shape, { depth, bevelEnabled: false });
    mesh(g, white, x, 806, 0).rotation.y = Math.PI / 2;
  }
  gable(1311, 0.07, [
    [-half, 2.78],
    [half, 2.78],
    [0, 5.83],
  ]);
  gable(2112, 58 / unit, [
    [-half, 2.79],
    [0, 2.79],
    [0, 5.83],
  ]);
  gable(2112, 58 / unit, [
    [0, peak],
    [span, sill],
    [span, 2.79],
    [half, 2.79],
    [0, 5.83],
  ]);
  box(2141, middle, 58, openingWidth, doorTop, sill - doorTop, white);
  const rise = peak - sill;
  box(2141, 801.75, 11, 0.085 * unit, sill, rise, charcoal, 0.003);
  box(2141, middle, 9, 0.055 * unit, sill, rise / 2, charcoal, 0.003);
  box(2141, middle, 15, openingWidth, sill, 0.074, charcoal, 0.003);
  box(
    2141,
    middle,
    10,
    Math.hypot(span, rise) * unit,
    (sill + peak) / 2 - 0.074,
    0.086,
    charcoal,
    0.002,
  ).rotation.x = -Math.atan2(rise, span);
  // Shallow track and a projecting stone sill above the terrace curtains.
  box(2105, middle, 18, openingWidth + 32, sill - 0.04, 0.041, stone, 0.005);
  box(2101, middle, 25, openingWidth + 88, 2.758, 0.054, white, 0.004);
  box(2089, middle, 3, openingWidth + 88, 2.7, 0.12, white, 0.004);
  box(1720, 895, 805, 14, 2.79, 3.12, white);
  box(1720, 806, 820, 18, 5.55, 0.18, oak);
  const sky = mesh(
    new T.SphereGeometry(65, 64, 32),
    new T.MeshBasicMaterial({ map: photo("meadow_2.webp"), side: T.BackSide }),
    1162,
    806,
    1.6,
  );
  sky.castShadow = false;
  const grass = photo("grass_ground.jpg");
  grass.repeat.set(11, 10);
  const lawn = mat("#ffffff", grass);
  lawn.color.setRGB(0.49, 1.22, 0.44);
  lawn.transparent = true;
  lawn.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <opaque_fragment>",
      `
    vec3 worldPos = cameraPosition - (vec4(vViewPosition,0.) * viewMatrix).xyz;
    diffuseColor.a*=1.-smoothstep(8.,17.,length(worldPos.xz*vec2(.73,1.)));
    #include <opaque_fragment>
  `,
    );
  };
  box(1162, 806, 6000, 4600, -0.23, 0.09, lawn).castShadow = false;
  for (let i = 0; i < 31; i++)
    box(2350, 381 + i * 20, 399, 19.5, -0.14, 0.09, oak);
  parent = contents;
  box(1162, 805, 2014, 1056, -0.105, 0.105, mat("#fffcf6", planks, 0.32));
  for (const [x, z, w, d] of [
    [844, 1095, 280, 387],
    [1150, 982, 302, 160],
    [1150, 1182, 302, 210],
    [1904, 1090, 416, 396],
    [1620, 1090, 124, 396],
  ]) {
    const n = Math.ceil(w / 91),
      k = Math.ceil(d / 91);
    for (let i = 0; i < n; i++)
      for (let j = 0; j < k; j++)
        box(
          x - w / 2 + ((i + 0.5) * w) / n,
          z - d / 2 + ((j + 0.5) * d) / k,
          w / n - 0.35,
          d / k - 0.35,
          0,
          0.009,
          stone,
        );
  }

  // A pinched seam, soft bulge and short creases at the corners.
  const pillow = new T.BoxGeometry(2, 2, 2, 24, 24, 8);
  const v = pillow.attributes.position;
  for (let i = 0; i < v.count; i++) {
    const x = v.getX(i),
      y = v.getY(i),
      z = v.getZ(i);
    const loft = Math.pow(Math.max(0, (1 - x * x) * (1 - y * y)), 0.49);
    const fold =
      0.082 * Math.cos(x * 31 + y * 7) * Math.pow(Math.abs(y), 4) +
      0.065 * Math.sin(y * 32) * Math.pow(Math.abs(x), 5);
    v.setXYZ(
      i,
      x * (0.92 + 0.08 * y * y),
      y * (0.92 + 0.08 * x * x),
      z * (0.048 + loft * (1 + fold * 4)),
    );
  }
  pillow.computeVertexNormals();
  function cushionAt(
    x: number,
    z: number,
    y: number,
    m: T.Material,
    width: number,
    height: number,
    tilt: number,
  ) {
    const o = mesh(
      pillow,
      m,
      x,
      z,
      y,
      width / unit / 2,
      height / unit / 2,
      0.132,
    );
    o.rotation.order = "YXZ";
    o.rotation.set(tilt, -Math.PI / 2, rand() * 0.36 - 0.18);
  }
  // Cloth falls over the sides of each mattress and gathers at the hem.
  const flax = cloth("#d4bd9f"),
    clay = cloth("#ac8674"),
    cream = cloth("#f9f0e2");
  function throwOver(
    x: number,
    z: number,
    y: number,
    width: number,
    depth: number,
    material: T.Material,
    turn = false,
  ) {
    const g = new T.PlaneGeometry(1, 1, 86, 36),
      p = g.attributes.position;
    const span = width / unit / 2;
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i) * (span * 2 + 0.57),
        v = p.getY(i);
      const t = Math.max(0, Math.abs(u) - span),
        a = Math.min(Math.PI / 2, t / 0.065);
      const wrinkle =
        0.01 * Math.sin(29 * u + v * 3) +
        0.008 * Math.cos(21 * u - 6 * v) +
        0.004 * Math.sin(65 * u + 3 * v);
      const side =
        Math.sign(u) *
        (Math.min(span, Math.abs(u)) +
          0.065 * Math.sin(a) +
          wrinkle * Math.sin(a));
      const rise =
        wrinkle * Math.cos(a) -
        0.065 * (1 - Math.cos(a)) -
        Math.max(0, t - 0.102) +
        0.014 * Math.cos(v * 10 + u * 2);
      p.setXYZ(
        i,
        side,
        rise,
        (v * depth) / unit +
          0.033 * Math.sin(u * 6 + v) +
          0.006 * Math.cos(u * 17),
      );
    }
    g.computeVertexNormals();
    material.side = T.DoubleSide;
    mesh(g, material, x, z, y).rotation.y = turn ? Math.PI / 2 : 0;
  }
  function daybed(x: number) {
    box(x, 465, 94, 246, 0, 0.08, nut, 0.005);
    box(x, 465, 109, 265, 0.074, 0.236, flax, 0.065);
    box(x + 6, 465, 98, 227, 0.3, 0.174, cream, 0.079);
    box(x - 41, 465, 24, 257, 0.29, 0.581, flax, 0.095);
    for (const s of [-1, 1])
      box(x, 465 + s * 122, 111, 21, 0.121, 0.54, flax, 0.081);
    for (const [i, z] of [388, 456, 525].entries()) {
      cushionAt(x - 16, z, 0.695, i % 2 ? clay : flax, 72, 65, 2.77);
    }
    cushionAt(x + 7, 411, 0.628, cream, 54, 46, 2.65);
    cushionAt(x + 6, 532, 0.637, cream, 57, 51, 2.71);
  }
  const view = photo("meadow_2.webp");
  function landscape(
    x: number,
    z: number,
    w: number,
    h: number,
    y: number,
    wallArt = false,
  ) {
    const g = new T.PlaneGeometry(w / unit, h),
      uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++)
      uv.setXY(i, 0.22 + uv.getX(i) * 0.19, 0.385 + uv.getY(i) * 0.29);
    const m = mat(wallArt ? "#dac9b6" : "#ffffff", view);
    m.name = wallArt ? "Mural" : "Monitor";
    if (wallArt)
      m.onBeforeCompile = (shader) => {
        shader.fragmentShader = shader.fragmentShader.replace(
          "#include <map_fragment>",
          "#include <map_fragment>\n diffuseColor.rgb=vec3(.62,.54,.445)+vec3(.32,.33,.32)*dot(diffuseColor.rgb,vec3(.3,.6,.1));",
        );
      };
    mesh(g, m, x, z, y).rotation.y = wallArt ? Math.PI / 2 : -Math.PI / 2;
  }
  function laptop(d: number) {
    box(d - 6, 493, 29, 44, 0.775, 0.015, charcoal, 0.006);
    box(d + 8, 493, 1, 44, 0.784, 0.231, charcoal, 0.004);
    landscape(d + 7.36, 493, 42, 0.209, 0.902);
    box(d - 15, 493, 8, 15, 0.79, 0.002, stone);
    for (let i = 0; i < 5; i++)
      for (let j = 0; j < 13; j++)
        box(d + 4 - i * 2.9, 475 + j * 3, 2.45, 2.55, 0.79, 0.005, nut);
    box(d - 21, 546, 20, 29, 0.774, 0.016, white, 0.003, 0.12);
    box(d - 24, 547, 1, 22, 0.791, 0.007, brass, 0.003, 0.22);
    disc(d - 20, 454, 6, 0.772, 0.095, ceramic);
    disc(d - 20, 454, 5, 0.867, 0.002, nut);
    mesh(
      new T.TorusGeometry(0.025, 0.005, 8, 24),
      ceramic,
      d - 20,
      460,
      0.82,
    ).rotation.y = Math.PI / 2;
  }
  // Soft furnishings and joinery, in drawing coordinates.
  const blade = new T.PlaneGeometry(1, 1, 4, 8);
  const bladePos = blade.attributes.position;
  for (let i = 0; i < bladePos.count; i++) {
    const u = bladePos.getX(i),
      v = bladePos.getY(i) + 0.5;
    bladePos.setXYZ(
      i,
      u * (0.008 + Math.pow(Math.sin(Math.PI * v), 0.73)),
      0.23 * Math.sin(v * Math.PI) - 0.34 * v * v + 0.2 * Math.abs(u),
      v,
    );
  }
  blade.computeVertexNormals();
  leaf.side = leaf2.side = T.DoubleSide;
  function plant(x: number, z: number, y = 0, size = 1) {
    const r = 19 * size;
    disc(x, z, r, y, 0.32 * size, stone);
    disc(x, z, r * 0.9, y + 0.32 * size, 0.01, nut);
    shadow(x, z, 3.8 * r, 3.8 * r, y + 0.02);
    for (let i = 0; i < 41; i++) {
      const a = i * 2.4,
        h = (0.16 + rand() * 0.59) * size,
        s = Math.sin(a),
        c = Math.cos(a);
      const stalk = disc(
        x + 7 * s * size,
        z + 7 * c * size,
        0.48 * size,
        y + 0.29 * size,
        h,
        leaf,
      );
      stalk.rotation.order = "YXZ";
      stalk.rotation.set(0.16, a, 0);
      const o = mesh(
        blade,
        i % 3 ? leaf : leaf2,
        x + (7 + (h * unit * 0.08) / size) * s * size,
        z + (7 + (h * unit * 0.08) / size) * c * size,
        y + 0.29 * size + h * 0.99,
        (0.055 + rand() * 0.082) * size,
        0.33 * size,
        (0.23 + rand() * 0.21) * size,
      );
      o.rotation.order = "YXZ";
      o.rotation.set(-0.21 - rand() * 0.94, a, rand() * 0.53 - 0.265);
    }
  }
  function pendant(x: number, z: number, y: number, top: number, r: number) {
    parent = roof;
    // Fit the ceiling rose to the actual underside of the sloped ceiling.
    const slope = top > 3 ? -0.613 : 0;
    const ceiling = slope
      ? 4.27 + ((z - 540) / unit) * Math.tan(0.613) - 0.07 / Math.cos(0.613)
      : 2.8;
    disc(x, z, 0.53, y, ceiling - y, charcoal);
    disc(x, z, 7.2, ceiling - 0.031, 0.033, charcoal).rotation.x = slope;
    disc(x, z, 2.1, ceiling - 0.059, 0.04, brass);
    disc(x, z, 4, y + 0.1, 0.12, brass);
    oval(x, z, y, r, 0.133, r, linen);
    disc(x, z, r * 0.77, y - 0.097, 0.014, glow);
    parent = contents;
  }
  function chair(x: number, z: number, angle = 0, stool = false) {
    const h = stool ? 0.66 : 0.43,
      c = Math.cos(angle),
      s = Math.sin(angle);
    for (const a of [-1, 1])
      for (const b of [-1, 1]) {
        const u = a * 19,
          v = b * 19;
        disc(x + c * u + s * v, z + c * v - s * u, 2.4, 0, h, nut);
      }
    box(x, z, 54, 51, h, 0.085, linen, 0.04, angle);
    box(
      x + s * 24,
      z + c * 24,
      55,
      9,
      h + 0.055,
      stool ? 0.2 : 0.355,
      cushion,
      0.036,
      angle,
    );
    shadow(x, z, 96, 98);
  }
  function wardrobe(x: number, z: number, n: number) {
    box(x + 3, z, 64, 382, 0, 0.045, nut);
    for (let i = 0; i < n; i++) {
      const p = z + ((i - (n - 1) / 2) * 384) / n;
      box(x, p, 71, 384 / n - 0.7, 0.04, 2.59, oak, 0.004);
      box(x - 36, p + 18, 2, 1.3, 0.83, 0.44, brass);
    }
    shadow(x, z, 147, 480);
  }
  function curtain(x: number, z: number, width: number, side = false) {
    for (let i = 0; i < width; i += 5) {
      const offset = (i % 10) * 0.72;
      const c = box(
        x + (side ? offset : i - width / 2),
        z + (side ? i - width / 2 : offset),
        side ? 10 : 7,
        side ? 7 : 10,
        0.025,
        2.75,
        linen,
        0.025,
      );
      c.rotation.y = (i % 10 ? 1 : -1) * 0.25;
    }
  }
  const gauze = new T.MeshStandardMaterial({
    color: "#fffdf8",
    transparent: true,
    opacity: 0.61,
    side: T.DoubleSide,
    depthWrite: false,
    roughness: 1,
  });
  gauze.name = "Veil";
  function voile(x: number, z: number, width: number, side = false) {
    const g = new T.PlaneGeometry(
      width / unit,
      2.77,
      Math.ceil(width * 0.85),
      12,
    );
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i),
        v = p.getY(i);
      const wave =
        u * 36 +
        0.32 * Math.sin(u * 11 + v * 0.93) +
        0.6 * Math.cos(u * 6 + v * 0.67);
      p.setXYZ(
        i,
        u + 0.009 * Math.sin(v * 1.63 + u * 5),
        v + 0.007 * Math.cos(wave * 2),
        0.034 * Math.cos(wave) + 0.011 * Math.sin(wave * 2),
      );
    }
    g.computeVertexNormals();
    const panel = mesh(g, gauze, x, z, 1.399);
    if (side) panel.rotation.y = -Math.PI / 2;
  }
  // Keep the centre clear so the two mullions align from the inside too.
  for (const s of [-1, 1])
    voile(2104, middle + s * (openingWidth / 2 - 29), 88, true);
  voile(1782, 341, 309);
  voile(425, 1282, 352);
  for (const [x, w] of [
    [453, 226],
    [808, 144],
    [1151, 144],
  ])
    voile(x, 327, w);
  // All prints are flush to the wall. Place the paper, ink and thin oak
  // moulding in the frame's local axes, with a continuous mat on all sides.
  function artwork(
    x: number,
    z: number,
    side: boolean,
    bottom: number,
    width: number,
    height: number,
    variant: number,
  ) {
    const w = width / unit;
    const layer = (
      u: number,
      v: number,
      depth: number,
      material: T.Material,
      geometry: T.BufferGeometry,
    ) => {
      const art = mesh(
        geometry,
        material,
        x + unit * (side ? depth : u),
        z + unit * (side ? -u : depth),
        bottom + v,
      );
      if (side) art.rotation.y = Math.PI / 2;
    };
    layer(0, height / 2, 0.012, nut, new T.BoxGeometry(w, height, 0.024));
    layer(
      0,
      height / 2,
      0.024,
      white,
      new T.BoxGeometry(w - 0.028, height - 0.028, 0.003),
    );
    const ink = [
      mat("#c59672"),
      mat("#7e8a77"),
      mat("#455849"),
      mat("#b46a4b"),
    ];
    const r = w * 0.375;
    const shape = (path: T.Shape, m: T.Material, n: number) =>
      layer(0, 0, 0.026 + n * 0.0006, m, new T.ShapeGeometry(path, 48));
    const sun = new T.Shape();
    sun.absarc(
      (variant % 2 ? -0.33 : 0.32) * r,
      height * 0.63,
      r * 0.38,
      0,
      Math.PI * 2,
      false,
    );
    shape(sun, ink[variant % 2 ? 0 : 3], 0);
    for (let i = 0; i < 3; i++) {
      const center = height * (0.49 - i * 0.096);
      const rise = ((i + variant) % 2 ? 1 : -1) * height * 0.09;
      const path = new T.Shape();
      path.moveTo(-r, height * 0.135);
      path.lineTo(-r, center + rise);
      path.bezierCurveTo(
        -r * 0.36,
        center + rise * 0.6,
        r * 0.35,
        center - rise * 1.6,
        r,
        center - rise * 0.52,
      );
      path.lineTo(r, height * 0.135);
      path.closePath();
      shape(path, ink[(i + variant) % 3], i + 1);
    }
  }
  function books(x: number, z: number, y: number) {
    for (let i = 0; i < 3; i++)
      box(
        x,
        z,
        32,
        22,
        y + i * 0.034,
        0.034,
        [nut, white, moss][i],
        0.004,
        i * 0.19,
      );
  }
  box(1529, 539, 325, 360, 0.008, 0.023, linen, 0.009);
  shadow(1706, 544, 196, 386, 0.04);
  box(1712, 546, 111, 294, 0.1, 0.235, linen, 0.08);
  for (let i = 0; i < 3; i++) {
    const z = 457 + i * 89;
    box(1700, z, 91, 88, 0.31, 0.16, linen, 0.067);
    box(1752, z, 32, 89, 0.3, 0.55, linen, 0.12).rotation.z = -0.11;
    cushionAt(
      1724,
      z + (i - 1) * 15,
      0.672,
      [moss, cushion, rust][i],
      59,
      58,
      0.28,
    );
  }
  for (const s of [-1, 1]) {
    box(1708, 546 + s * 137, 112, 25, 0.23, 0.46, linen, 0.072);
    for (const a of [-1, 1])
      disc(1708 + a * 42, 546 + s * 129, 4, 0, 0.108, nut);
  }
  cushionAt(1709, 641, 0.646, linen, 49, 47, 0.34);
  artwork(1498, 334, false, 1.1, 98, 1.04, 0);
  for (let i = 0; i < 12; i++) box(1351 + i * 6, 337, 4, 6, 0, 2.8, oak);
  parent = roof;
  for (const [x, z, s] of [
    [2530, 921, 1.4],
    [2472, 955, 0.78],
    [2560, 385, 1.24],
    [1682, 18, 0.84],
    [1590, -9, 1.53],
  ])
    plant(x, z, -0.052, s);
  // Let the garden remain visible through the glazing.
  for (const z of [570, 774]) {
    for (const a of [-1, 1])
      for (const b of [-1, 1])
        disc(2330 + a * 87, z + 36 * b, 3, -0.05, 0.29, nut);
    box(2330, z, 225, 89, 0.205, 0.068, oak, 0.016);
    box(2363, z, 155, 87, 0.274, 0.094, linen, 0.039);
    box(2254, z, 87, 87, 0.467, 0.096, linen, 0.038).rotation.z = -0.49;
  }
  parent = contents;
  for (const [x, z, r, h] of [
    [1488, 505, 55, 0.38],
    [1530, 582, 38, 0.285],
  ]) {
    shadow(x, z, r * 3.2, r * 3.2, 0.038);
    disc(x, z, r * 0.63, 0.027, h - 0.027, nut);
    disc(x, z, r, h, 0.041, stone);
  }
  books(1488, 505, 0.425);
  plant(1530, 582, 0.33, 0.32);
  for (let i = 0; i < 36; i++) box(1323, 355 + i * 4.8, 6, 3.5, 0, 2.8, oak);
  box(1336, 531, 18, 231, 0.05, 2.7, stone);
  box(1349, 530, 7, 187, 0.79, 0.884, charcoal, 0.012);
  box(1345, 530, 51, 369, 0.145, 0.264, nut, 0.012);
  for (let i = 0; i < 4; i++) box(1371, 395 + i * 90, 2, 89, 0.16, 0.238, oak);
  plant(1403, 374, 0.031, 1.01);
  // This wall rises past curtain height under the vault.
  box(1780, 347, 385, 29, 2.758, 0.05, white, 0.004);
  box(1780, 360, 385, 3, 2.71, 0.105, white, 0.004);
  curtain(1627, 347, 54);
  curtain(1938, 347, 54);
  curtain(2096, start, 64, true);
  curtain(2096, 806, 64, true);
  // Oval table with fluted pedestals.
  shadow(1942, 544, 230, 336);
  for (const z of [495, 593]) {
    disc(1942, z, 27, 0, 0.728, nut);
    for (let i = 0; i < 34; i++)
      disc(
        1942 + 26 * Math.sin(i * 0.185),
        z + 26 * Math.cos(i * 0.185),
        2.3,
        0,
        0.72,
        oak,
      );
  }
  box(1942, 544, 110, 197, 0.716, 0.068, oak, 0.034);
  for (const z of [496, 592]) {
    chair(1872, z, -Math.PI / 2);
    chair(2012, z, Math.PI / 2);
  }
  chair(1942, 424, Math.PI);
  chair(1942, 664);
  plant(1942, 544, 0.79, 0.51);
  for (const z of [496, 592])
    for (const s of [-1, 1]) {
      const x = 1942 + s * 34;
      disc(x, z, 17, 0.785, 0.013, stone);
      disc(x, z, 14, 0.797, 0.009, ceramic);
      box(x, z - 21, 23, 1.3, 0.79, 0.008, brass);
      disc(x - s * 14, z + 21, 4.7, 0.785, 0.113, glass);
    }
  pendant(1942, 544, 1.82, 4.76, 52);
  for (const x of [344, 565, 740, 875, 1084, 1218]) curtain(x, 332, 38);
  for (const [i, [x, d]] of [
    [255, 554],
    [663, 919],
    [1025, 1266],
  ].entries()) {
    const accent = [rust, moss, cushion][i];
    shadow(x, 456, 198, 332);
    box(x + 45, 509, 183, 257, 0.008, 0.016, linen, 0.006);
    if (i === 0) {
      daybed(x);
      landscape(200, 531, 414, 2.7, 1.44, true);
      plant(323, 384, 0, 1.05);
    } else {
      box(x, 449, 91, 212, 0, 0.107, nut, 0.008);
      box(x, 449, 109, 237, 0.103, 0.25, oak, 0.028);
      box(x, 342, 112, 14, 0.075, 0.94, accent, 0.05);
      box(x, 455, 108, 217, 0.34, 0.19, linen, 0.085);
      box(x, 486, 113, 166, 0.424, 0.155, white, 0.067);
      throwOver(x, 523, 0.614, 111, 72, i === 1 ? moss : clay);
      for (const [j, shade] of [cream, flax, accent].entries()) {
        mesh(
          pillow,
          shade,
          x + (j === 0 ? -8 : j === 1 ? 10 : 1),
          367 + j * 21,
          0.737 - j * 0.031,
          0.34 - j * 0.043,
          0.235 - j * 0.023,
          0.122,
        ).rotation.set(-0.33 - j * 0.057, 0.09 - j * 0.1, 0.074 - j * 0.055);
      }
      box(x + 84, 370, 42, 40, 0, 0.03, nut, 0.003);
      box(x + 84, 370, 50, 48, 0.025, 0.42, oak, 0.025);
      books(x + 84, 370, 0.45);
      pendant(x + 82, 372, 1.35, 2.8, 18);
    }
    box(d, 493, 72, 170, 0.73, 0.041, oak, 0.013);
    for (const z of [418, 568]) box(d, z, 68, 6, 0, 0.73, nut);
    chair(d - 54, 487, -Math.PI / 2);
    plant(d, 438, 0.78, 0.4);
    books(d + 12, 543, 0.775);
    laptop(d);
    if (i) {
      box(d + 2, 654, 67, 142, 0, 2.42, nut, 0.008);
      for (const sign of [-1, 1]) {
        box(d - 33.5, 654 + sign * 35.5, 4, 70.5, 0.045, 2.375, oak, 0.004);
        box(d - 37, 654 + sign * 6, 3, 1.5, 0.86, 0.36, brass);
      }
    }
    if (i === 1) {
      // Centre both pieces along the bed. The bottom of the frame clears
      // the top of the timber cap by 14 cm.
      for (let j = 0; j < 36; j++) box(609.5, 332 + j * 7, 5, 5, 0, 1.19, oak);
      box(610, 454.5, 6, 252, 1.19, 0.02, oak, 0.004);
      artwork(607, 454.5, true, 1.35, 84, 0.87, 1);
    } else if (i === 2) {
      box(x - 53, 519, 5, 398, 0, 1.28, moss);
      box(x - 52, 519, 7, 398, 1.28, 0.031, oak);
      for (const [j, z] of [420, 544].entries())
        artwork(969, z, true, 1.48, 79, 0.76, j + 2);
    }
  }
  // Back-to-back built-ins, each accessible from its own bedroom.
  box(328, 779, 256, 68, 0, 2.56, nut);
  box(260, 857, 120, 54, 0, 2.56, nut);
  for (const [front, sign, width, count] of [
    [743, -1, 64, 4],
    [886, 1, 60, 2],
  ]) {
    for (let i = 0; i < count; i++) {
      const x = 200 + (i + 0.5) * width;
      box(x, front, width - 0.65, 4, 0.04, 2.52, oak, 0.004);
      box(
        x + (i % 2 ? -1 : 1) * (width / 2 - 6),
        front + sign * 3.5,
        1.5,
        3,
        0.86,
        0.36,
        brass,
      );
    }
  }
  wardrobe(654, 1096, 6);
  wardrobe(1509, 1096, 6);
  curtain(251, 1273, 72);
  curtain(592, 1273, 70);
  box(360, 1105, 302, 290, 0.01, 0.023, linen);
  shadow(325, 1105, 376, 288, 0.042);
  box(325, 1105, 214, 178, 0, 0.115, nut, 0.005);
  box(325, 1105, 240, 196, 0.108, 0.26, nut, 0.044);
  box(216, 1105, 19, 211, 0.07, 1.12, cushion, 0.072);
  box(335, 1105, 216, 195, 0.36, 0.19, linen, 0.084);
  box(363, 1105, 167, 198, 0.46, 0.17, white, 0.08);
  for (const s of [-1, 1]) {
    box(252, 1105 + s * 46, 48, 90, 0.5, 0.18, linen, 0.082).rotation.z = -0.19;
    cushionAt(285, 1105 + s * 43, 0.693, moss, 76, 51, 2.58);
    disc(244, 1105 + s * 126, 26, 0, 0.453, oak);
    pendant(244, 1105 + s * 126, 1.19, 2.8, 20);
  }
  throwOver(395, 1105, 0.67, 194, 81, flax, true);
  for (const s of [-1, 1])
    cushionAt(252, 1105 + s * 46, 0.825, cream, 91, 73, 2.99);
  cushionAt(311, 1105, 0.726, clay, 78, 43, 2.72);
  for (let i = 0; i < 36; i++) box(201, 978 + i * 7, 5, 5, 0, 1.43, oak);
  box(202, 1103, 6, 253, 1.43, 0.02, glow);
  for (const [j, z] of [1053, 1157].entries())
    artwork(199, z, true, 1.6, 86, 0.74, 4 + j);
  plant(538, 1252);
  books(244, 1231, 0.455);
  for (let i = 0; i < 12; i++) box(394 + i * 5, 832, 3, 6, 0, 2.79, oak);
  // Kitchen, food store and fitted appliances.
  function counter(x: number, z: number, w: number, d: number) {
    box(x, z, w - 12, d - 12, 0, 0.033, nut);
    box(x, z, w - 4, d - 4, 0.03, 0.863, oak);
    box(x, z, w, d, 0.893, 0.047, stone, 0.012);
  }
  // The cut-out goes through the worktop AND the supporting units.
  box(1903, 1253, 398, 59, 0, 0.718, nut);
  for (const [a, b] of [
    [1696, 1898],
    [1972, 2112],
  ]) {
    box((a + b) / 2, 1253, b - a, 68, 0.71, 0.183, oak);
    box((a + b) / 2, 1253, b - a, 72, 0.893, 0.047, stone);
  }
  for (const [a, b] of [
    [1217, 1227],
    [1271, 1289],
  ])
    box(1935, (a + b) / 2, 74, b - a, 0.893, 0.047, stone);
  counter(2076, 1101, 72, 232);
  counter(2007, 936, 210, 98);
  for (let i = 0; i < 5; i++) {
    box(1731 + i * 68, 1217, 67, 3, 0.091, 0.793, moss);
    box(1731 + i * 68, 1214, 21, 3, 0.8, 0.013, brass);
  }
  // Two drawer banks flank the 60 cm oven directly below the hob.
  const ovenEnamel = mat("#1d2020", undefined, 0.17, 0.28);
  const ovenFrame = mat("#343a38", undefined, 0.26, 0.54);
  for (const [z, width] of [
    [1014, 57],
    [1167, 99],
  ]) {
    for (const [y, height] of [
      [0.09, 0.31],
      [0.408, 0.29],
      [0.706, 0.177],
    ]) {
      box(2040, z, 4, width, y, height, moss, 0.004);
      box(2034, z, 1.35, 25, y + height - 0.065, 0.012, brass, 0.005);
      for (const end of [-10, 10])
        box(2036, z + end, 4, 1, y + height - 0.065, 0.011, brass);
    }
  }
  box(2040, 1080, 4, 73, 0.09, 0.183, moss, 0.004);
  box(2039, 1080, 5, 73, 0.28, 0.603, ovenFrame, 0.006);
  box(2036, 1080, 1.6, 72, 0.287, 0.471, ovenEnamel, 0.004);
  box(2035, 1080, 1, 58, 0.343, 0.304, mat("#303234", undefined, 0.13), 0.006);
  for (let i = 0; i < 8; i++)
    box(2034.4, 1080, 0.3, 55, 0.355 + i * 0.004, 0.0015, ovenFrame);
  for (const z of [1053, 1107]) {
    box(2032, z, 7, 2, 0.691, 0.019, ovenFrame);
    const dial = disc(2034, z, 2.8, 0.81, 0.026, charcoal);
    dial.rotation.z = Math.PI / 2;
    box(2032.35, z, 0.3, 0.3, 0.834, 0.01, white);
  }
  box(2029, 1080, 2.6, 60, 0.689, 0.022, ovenFrame, 0.009);
  box(2036, 1080, 1.6, 34, 0.775, 0.09, ovenEnamel, 0.003);
  for (const z of [1074, 1078, 1082, 1086])
    box(2035, z, 0.4, 1.8, 0.817, 0.003, glow);
  // Drawer fronts on the working side of the peninsula.
  for (const x of [1936, 2005]) {
    for (const y of [0.09, 0.49]) {
      box(x, 984, 67, 3, y, 0.392, moss, 0.004);
      box(x, 989, 26, 1.3, y + 0.316, 0.012, brass, 0.004);
      for (const end of [-10, 10])
        box(x + end, 987, 1, 4, y + 0.316, 0.011, brass);
    }
  }
  for (let i = 0; i < 40; i++) box(1908 + i * 5, 889, 4, 5, 0.04, 0.855, nut);
  porcelain(
    1935,
    1249,
    [
      [40, 25, 0.938],
      [40, 25, 0.944],
      [39.7, 24.7, 0.947],
      [36.6, 21.6, 0.947],
      [36.1, 21.1, 0.942],
      [35.8, 20.8, 0.93],
      [35, 20, 0.783],
      [34, 19, 0.769],
      [32, 17, 0.761],
      [6, 6, 0.746],
      [4, 4, 0.745],
    ],
    0.23,
    mat("#494b49", undefined, 0.36),
  );
  disc(1935, 1249, 6, 0.741, 0.007, brass);
  disc(1935, 1249, 5.2, 0.748, 0.002, charcoal);
  disc(1935, 1249, 4.2, 0.75, 0.004, stone);
  function mixer(x: number, z: number, y: number) {
    disc(x, z, 3.8, y, 0.008, brass);
    disc(x, z, 2.7, y + 0.008, 0.12, brass);
    box(x + 3, z, 7, 1.8, y + 0.104, 0.017, brass, 0.005);
    box(x + 6, z, 1.4, 1.4, y + 0.11, 0.077, brass, 0.004);
    const path = new T.CatmullRomCurve3(
      [
        [0, 0.12],
        [0, 0.25],
        [-0.016, 0.299],
        [-0.055, 0.33],
        [-0.112, 0.342],
        [-0.167, 0.328],
        [-0.207, 0.286],
        [-0.212, 0.234],
      ].map(([v, h]) => new T.Vector3(0, h, v)),
    );
    mesh(new T.TubeGeometry(path, 48, 0.012, 20, false), brass, x, z, y);
    disc(x, z - 0.212 * unit, 1.85, y + 0.211, 0.032, brass);
    disc(x, z - 0.212 * unit, 1.36, y + 0.21, 0.002, charcoal);
  }
  mixer(1935, 1280, 0.94);
  box(2074, 1080, 59, 86, 0.94, 0.012, charcoal);
  for (const z of [1061, 1099])
    for (const x of [2061, 2087]) {
      disc(x, z, 12, 0.952, 0.002, brass);
      disc(x, z, 11.5, 0.954, 0.001, charcoal);
    }
  box(2079, 1080, 62, 92, 1.76, 1.04, oak);
  box(2079, 1080, 61, 92, 1.732, 0.035, charcoal);
  box(2079, 1080, 44, 68, 1.73, 0.005, glow);
  // Handmade warm porcelain with recessed joints, above the worktop.
  const backsplash = ["#ebe4d6", "#e4dfd1", "#eee8db", "#e9e3d8"].map((c) =>
    mat(c, undefined, 0.27),
  );
  box(2110, 1086, 3, 278, 0.94, 0.79, mat("#bdb7aa"));
  for (let i = 0; i < 20; i++)
    for (let j = 0; j < 3; j++)
      box(
        2108,
        921.4 + i * 16.8,
        1.5,
        16.45,
        0.941 + j * 0.266,
        0.263,
        backsplash[(i * 7 + j * j) % 4],
        0.0025,
      );
  for (const z of [990, 1172]) {
    box(2086, z, 50, 91, 1.585, 1.214, oak, 0.006);
    box(2085, z, 16, 85, 1.576, 0.009, glow);
  }
  for (const [x, z, w, h, m] of [
    [2097, 1199, 40, 0.36, oak],
    [2088, 1211, 27, 0.27, nut],
  ] as const) {
    box(x, z, 3.2, w, 0.94, h, m, 0.012).rotation.z = -0.14;
    box(x + h * 16, z, 3.2, 7, 0.94 + h - 0.01, 0.083, m, 0.012).rotation.z =
      -0.14;
  }
  for (const z of [987, 1010, 1153]) {
    disc(2079, z, 10, 0.94, 0.18, ceramic);
    disc(2079, z, 10, 1.12, 0.025, nut);
  }
  box(1734, 974, 73, 145, 0.01, 2.67, nut);
  for (const z of [938, 1010]) {
    for (const [y, h] of [
      [0.09, 0.69],
      [0.79, 1.35],
      [2.15, 0.5],
    ])
      box(1771, z, 4, 71, y, h, moss, 0.005);
    const handleZ = z === 938 ? 966 : 982;
    box(1779, handleZ, 1.8, 1.8, 0.88, 0.54, brass, 0.006);
    for (const y of [0.91, 1.38]) box(1776, handleZ, 6, 1.8, y, 0.014, brass);
  }
  for (const x of [1940, 2000, 2061]) {
    chair(x, 858, Math.PI, true);
    pendant(x, 933, 1.836, 2.84, 17);
  }
  plant(1782, 1250, 0.94, 0.54);
  oval(1971, 937, 0.99, 24, 0.06, 24, nut);
  for (let i = 0; i < 7; i++)
    oval(
      1971 + 13 * Math.cos(i),
      937 + 12 * Math.sin(i),
      1.055,
      6,
      0.05,
      6,
      rust,
    );
  // A 102 cm wide walk-in pantry. Full-depth cabinets at each end leave
  // a clear path between the kitchen door and the worktops.
  function pantry() {
    const sage = mat("#667160"),
      tea = mat("#352b21"),
      wheat = mat("#e0ad5d"),
      honey = mat("#bd8044"),
      oil = mat("#354325", undefined, 0.19),
      berries = mat("#872c22", undefined, 0.31),
      oat = mat("#d6bd91"),
      crock = mat("#e2dfd0", undefined, 0.24),
      bottleGlass = glass.clone();
    bottleGlass.color.set("#e5f2ee");
    let state = 772;
    const random = () => (state = (state * 16807) % 2147483647) / 2147483647;
    // Turned glass, with neck, shoulder and rolled lip. Dimensions in plan units.
    function vessel(
      x: number,
      z: number,
      y: number,
      m: T.Material,
      profile: [number, number][],
    ) {
      const curve = profile.map(([r, h]) => new T.Vector2(r / unit, h / unit));
      mesh(new T.LatheGeometry(curve, 48), m, x, z, y);
    }
    const grainShape = new T.IcosahedronGeometry(1, 0);
    function jar(
      x: number,
      z: number,
      y: number,
      h: number,
      fill: T.Material,
      kind = "grain",
    ) {
      const r = kind === "preserve" ? 5.7 : 8;
      vessel(x, z, y, bottleGlass, [
        [0, 0],
        [r - 0.5, 0],
        [r, 0.6],
        [r, h - 3],
        [r - 0.35, h - 2],
        [r - 1, h - 1],
        [r - 1, h],
        [r - 1.6, h],
      ]);
      const level = h * (kind === "pasta" ? 0.87 : 0.65 + random() * 0.15);
      if (kind === "pasta") {
        for (let i = 0; i < 78; i++) {
          const a = i * 2.4,
            d = Math.sqrt(i) * 0.76;
          disc(
            x + Math.cos(a) * d,
            z + Math.sin(a) * d,
            0.37,
            y + 0.006,
            (level + random() * 1.4) / unit,
            i % 4 ? wheat : oat,
          );
        }
      } else {
        disc(x, z, r - 0.75, y + 0.006, (level - 0.8) / unit, fill);
        if (kind !== "preserve") {
          for (let i = 0; i < 410; i++) {
            const a = i * 2.4,
              cap = i >= 330,
              d = cap ? random() ** 0.5 * (r - 0.85) : r - 0.85;
            const elev = cap ? level : 1 + random() * (level - 1.5);
            mesh(
              grainShape,
              i % 6 ? fill : fill === tea ? nut : wheat,
              x + Math.sin(a) * d,
              z + Math.cos(a) * d,
              y + elev / unit,
              0.005,
              0.004,
              0.005,
            ).rotation.y = a;
          }
        }
      }
      const lid = kind === "preserve" ? brass : oak;
      disc(x, z, r - 0.5, y + (h - 0.55) / unit, 0.007, charcoal);
      disc(
        x,
        z,
        r + 0.1,
        y + h / unit,
        kind === "preserve" ? 0.009 : 0.019,
        lid,
      );
      // Small printed labels face the aisle.
      const dz = z < 1100 ? 1 : -1;
      box(x, z + dz * r, 7.4, 0.28, y + (h * 0.38) / unit, 0.042, white, 0.001);
      for (const [w, dy] of [
        [4.8, 0.028],
        [3.1, 0.017],
        [2.5, 0.012],
      ])
        box(
          x,
          z + dz * (r + 0.18),
          w,
          0.12,
          y + (h * 0.38) / unit + dy,
          0.0018,
          tea,
        );
    }
    function basket(x: number, z: number, y: number) {
      box(x, z, 47, 32, y, 0.2, honey, 0.025);
      for (let i = 0; i < 18; i++)
        box(x, z, 47.6, 32.6, y + i * 0.011, 0.009, i % 3 ? oat : honey, 0.004);
      for (let i = 0; i < 19; i++)
        box(
          x - 22.5 + i * 2.5,
          z,
          0.68,
          33,
          y,
          0.207,
          i % 3 ? honey : nut,
          0.002,
        );
      box(x, z, 48, 33.6, y + 0.194, 0.014, honey, 0.006);
      box(x, z, 45, 30.6, y + 0.205, 0.003, tea, 0.001);
      box(
        x,
        z + (z < 1100 ? 16.8 : -16.8),
        11,
        1,
        y + 0.105,
        0.038,
        nut,
        0.004,
      );
      box(x, z + (z < 1100 ? 17.4 : -17.4), 9, 0.4, y + 0.111, 0.026, white);
    }
    // Shallow spice storage opposite the doorway. A depth of 14 cm leaves
    // 88 cm clear in front of the rack in this narrow walk-in pantry.
    box(1560, 1095, 2, 218, 0.87, 1.31, sage, 0.004);
    for (const z of [987, 1203]) box(1568, z, 17, 2, 0.87, 1.31, oak, 0.003);
    for (const y of [0.89, 1.245, 1.535, 1.845, 2.18]) {
      box(1568, 1095, 17, 214, y - 0.022, 0.022, oak, 0.004);
      box(1574, 1095, 1.4, 206, y - 0.026, 0.004, glow);
      if (y === 2.18) continue;
      box(1576, 1095, 0.9, 214, y + 0.052, 0.008, brass, 0.003);
      for (const z of [991, 1095, 1199]) box(1576, z, 1, 1, y, 0.055, brass);
    }
    for (let i = 0; i < 12; i++) {
      const z = 1005 + i * 16.5;
      const fill = [wheat, berries, oat, tea, oil, honey][i % 6];
      // Rotate the glazed jars and their small paper labels towards the door.
      for (const [y, h] of [
        [1.245, 19],
        [1.535, i % 3 === 0 ? 24 : 21],
      ]) {
        const first = contents.children.length;
        jar(
          1568,
          z,
          y,
          h,
          y > 1.5 ? fill : [tea, honey, berries][i % 3],
          "preserve",
        );
        const center = new T.Vector3(X(1568), y, Z(z));
        const axis = new T.Vector3(0, 1, 0);
        const angle = z < 1100 ? Math.PI / 2 : -Math.PI / 2;
        for (const child of contents.children.slice(first)) {
          child.position.sub(center).applyAxisAngle(axis, angle).add(center);
          child.rotateY(angle);
        }
      }
    }
    for (let i = 0; i < 9; i++) {
      const z = 1010 + i * 21;
      const h = i % 3 === 1 ? 33 : 29;
      vessel(1568, z, 0.89, i % 3 === 1 ? honey : oil, [
        [0, 0],
        [5, 0],
        [5.3, 1],
        [5.3, h - 10],
        [4.5, h - 8],
        [2, h - 6],
        [2, h],
        [0, h],
      ]);
      disc(1568, z, 2.4, 0.89 + h / unit, 0.019, nut);
      box(1573.35, z, 0.2, 6, 0.96, 0.063, white);
      box(1573.48, z, 0.1, 4, 0.998, 0.004, tea);
      box(1573.48, z, 0.1, 2.8, 0.988, 0.002, tea);
      const height = i % 3 === 0 ? 0.229 : 0.178;
      disc(1568, z, 6.8, 1.845, height, i % 4 === 0 ? sage : crock);
      disc(1568, z, 7, 1.845 + height, 0.019, oak);
      disc(1568, z, 1.6, 1.864 + height, 0.012, brass);
    }
    for (const dir of [1, -1]) {
      const at = (d: number) => (dir === 1 ? 901 + d : 1289 - d);
      box(1621, at(28), 122, 55, 0, 0.86, sage);
      for (let i = 0; i < 3; i++) {
        const y = 0.085 + i * 0.255;
        box(1621, at(57), 121, 3, y, 0.25, sage, 0.005);
        box(1621, at(61), 27, 1.2, y + 0.178, 0.011, brass, 0.004);
        for (const x of [1610, 1632])
          box(x, at(59.6), 1, 3, y + 0.178, 0.011, brass);
      }
      box(1621, at(31), 123, 62, 0.85, 0.036, stone, 0.005);
      box(1621, at(1.7), 123, 3, 0.885, 0.11, stone, 0.004);
      for (const x of [1561, 1681])
        box(x, at(20), 3, 40, 0.89, 1.54, oak, 0.004);
      for (const y of [1.32, 1.735, 2.1, 2.43]) {
        box(1621, at(20), 118, 40, y - 0.028, 0.028, oak, 0.004);
        box(1621, at(35), 114, 1.1, y - 0.032, 0.004, glow);
      }
      basket(1592, at(19), 2.1);
      basket(1649, at(19), 2.1);
      if (dir === -1) {
        // Coffee counter opposite the dry goods. Stacked plates, bowls and cups.
        for (const [x, z, n, r] of [
          [1582, 22, 6, 15],
          [1620, 22, 5, 16],
          [1658, 22, 7, 13],
        ]) {
          for (let i = 0; i < n; i++)
            vessel(x, at(z), 1.735 + i * 0.018, crock, [
              [0, 0],
              [r * 0.59, 0],
              [r, 2.5],
              [r, 3.1],
              [r * 0.64, 0.7],
              [0, 0.7],
            ]);
          for (let i = 0; i < 3; i++)
            vessel(
              x,
              at(z),
              1.735 + n * 0.018 + 0.013 + i * 0.033,
              x === 1620 ? sage : crock,
              [
                [0, 0],
                [5, 0],
                [9, 4],
                [10, 8],
                [9.3, 8],
                [8.6, 4],
                [4, 1],
                [0, 1],
              ],
            );
        }
        for (let i = 0; i < 4; i++) {
          const x = 1575 + i * 19;
          const m = i % 2 ? stone : sage;
          vessel(x, at(24), 1.32, m, [
            [0, 0],
            [4, 0],
            [5.6, 2],
            [5.6, 12],
            [5, 12],
            [5, 2],
            [0, 1],
          ]);
          mesh(
            new T.TorusGeometry(0.032, 0.006, 8, 24),
            m,
            x + 6,
            at(24),
            1.375,
          );
        }
        jar(1660, at(24), 1.32, 25, tea);
        plant(1581, at(30), 0.886, 0.265);
        for (const x of [1608, 1623, 1638])
          jar(x, at(23), 0.886, 18, tea, "preserve");
        vessel(1660, at(29), 0.886, oil, [
          [0, 0],
          [10, 0],
          [10, 4],
          [7, 20],
          [3, 23],
          [3, 28],
          [0, 28],
        ]);
        disc(1660, at(29), 4, 1.114, 0.012, brass);
        continue;
      }
      for (const [i, f] of [
        tea,
        berries,
        berries,
        oil,
        berries,
        tea,
        oil,
      ].entries()) {
        jar(1574 + i * 15.3, at(23), 1.735, 15 + (i % 3) * 2, f, "preserve");
        jar(1574 + i * 15.3, at(8), 1.735, 20, f, "preserve");
      }
      jar(1577, at(25), 1.32, 39, wheat, "pasta");
      jar(1597, at(26), 1.32, 34, wheat, "pasta");
      jar(1618, at(23), 1.32, 27, tea);
      jar(1639, at(25), 1.32, 31, oat);
      jar(1660, at(23), 1.32, 22, honey);
      for (const x of [1575, 1589, 1602]) {
        const h = x === 1589 ? 41 : 35;
        const z = at(x === 1589 ? 31 : 23);
        vessel(x, z, 0.886, oil, [
          [0, 0],
          [4.8, 0],
          [5.3, 0.6],
          [5.3, h - 14],
          [5, h - 12],
          [2, h - 9],
          [1.8, h],
          [0, h],
        ]);
        disc(x, z, 2.16, 0.886 + (h - 4) / unit, 0.038, brass);
        disc(x, z, 5.34, 0.944, 0.11, x === 1575 ? sage : white);
        disc(x, z, 5.37, 0.96, 0.003, brass);
      }
      // Bread boards, shallow stoneware fruit bowl and fresh herbs.
      for (const [x, w, h, d] of [
        [1620, 31, 0.32, 6],
        [1642, 25, 0.236, 10],
      ]) {
        box(x, at(d), w, 3, 0.886, h, oak, 0.012);
        box(x, at(d), 6, 2.7, 0.88 + h, 0.077, oak, 0.01);
        disc(x, at(d), 1, 0.928 + h, 0.004, nut).rotation.x = Math.PI / 2;
      }
      vessel(1631, at(42), 0.886, crock, [
        [0, 0],
        [10, 0],
        [15, 5],
        [17, 11],
        [16, 11],
        [14, 6],
        [9, 1],
        [0, 1],
      ]);
      for (let i = 0; i < 7; i++) {
        const a = i * 1.04;
        oval(
          1631 + Math.sin(a) * (i === 6 ? 0 : 10),
          at(42 + Math.cos(a) * (i === 6 ? 0 : 10)),
          i === 6 ? 1.005 : 0.966,
          4.7,
          0.04,
          5.4,
          i % 2 ? wheat : leaf2,
        );
      }
      plant(1665, at(24), 0.886, 0.345);
    }
  }
  const beforePantry = seed;
  pantry();
  seed = beforePantry;
  // Bathrooms and utility room
  for (const [x, z, n] of [
    [1251, 1057, 8],
    [941, 907, 7],
  ]) {
    for (let i = 0; i < n; i++) box(x - 42 + i * 12, z, 11.5, 4, 0, 2.8, moss);
  }
  for (let i = 0; i < 6; i++)
    box(980, 1134 + i * 25, 4, 24.5, 0.52, 2.28, stone);
  // Bath ledge extends from the tile face (x=978) towards the tub.
  // Horizontal dimensions use plan units, elevations are in metres.
  const ledge = 1.18;
  const ledgeX = 966;
  box(ledgeX, 1199, 25, 166, ledge - 0.038, 0.038, oak, 0.004);
  // A low ceramic pot and amber pump bottle on a shallow stone tray.
  box(ledgeX, 1152, 18, 38, ledge, 0.014, stone, 0.006);
  const tray = ledge + 0.014;
  disc(ledgeX, 1144, 6.4, tray, 0.075, ceramic);
  disc(ledgeX, 1144, 6.45, tray + 0.075, 0.012, oak);
  disc(ledgeX, 1161, 4.7, tray, 0.14, nut);
  disc(ledgeX, 1161, 4.78, tray + 0.034, 0.065, linen);
  disc(ledgeX, 1161, 2.45, tray + 0.14, 0.021, brass);
  disc(ledgeX, 1161, 0.85, tray + 0.161, 0.021, brass);
  box(ledgeX - 2, 1161, 6.3, 1.7, tray + 0.182, 0.008, brass, 0.003);
  plant(ledgeX, 1251, ledge, 0.39);
  // Rounded profiles keep the bowl, rim and drain continuous up close.
  function porcelain(
    x: number,
    z: number,
    profile: [number, number, number][],
    power: number,
    material: T.Material,
  ) {
    const vertices: number[] = [],
      uv: number[] = [],
      triangles: number[] = [];
    const segments = 96;
    const curve = (a: number) => Math.sign(a) * Math.pow(Math.abs(a), power);
    for (const [j, [w, d, h]] of profile.entries()) {
      for (let i = 0; i <= segments; i++) {
        const a = (i / segments) * Math.PI * 2;
        vertices.push(
          (w / unit) * curve(Math.cos(a)),
          h,
          (d / unit) * curve(Math.sin(a)),
        );
        uv.push(i / segments, j / (profile.length - 1));
        const v = j * (segments + 1) + i;
        if (j && i)
          triangles.push(
            v - segments - 2,
            v - 1,
            v,
            v - segments - 2,
            v,
            v - segments - 1,
          );
      }
    }
    const geo = new T.BufferGeometry();
    geo.setIndex(triangles);
    geo.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
    geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    geo.computeVertexNormals();
    material.side = T.DoubleSide;
    mesh(geo, material, x, z, 0);
  }
  const porcelainGlaze = mat("#fffdf6", undefined, 0.14);
  porcelainGlaze.name = "Glaze";
  const mirror = mat("#e6ebe7", undefined, 0.025, 1);
  mirror.name = "Mirror";
  const bronze = mat("#e0c397", undefined, 0.2, 0.9);
  const tile = mat("#ded2c0", undefined, 0.41);
  tile.name = "Travertine";
  // Large-format tiles with narrow joints. Leave the openings clear.
  for (const [start, end, wallZ] of [[1000, 1203, 1061]]) {
    const w = (end - start) / 3;
    for (let i = 0; i < 3; i++)
      for (let row = 0; row < 4; row++) {
        box(
          start + (i + 0.5) * w,
          wallZ,
          w - 0.35,
          1.3,
          0.7 * row,
          0.697,
          tile,
          0.001,
        );
      }
  }
  for (let col = 0; col < 4; col++)
    for (let row = 0; row < 4; row++)
      box(705, 950 + col * 96, 1.6, 95.7, 0.7 * row, 0.697, tile, 0.001);
  for (const [x, z] of [
    [1040, 963],
    [946, 1005],
  ]) {
    const sign = x === 1040 ? -1 : 1;
    const back = x + sign * 32;
    box(back, z, 16, 56, 0, 1.137, tile, 0.008);
    box(back, z, 17, 57, 1.137, 0.023, stone, 0.006);
    box(back - sign * 8.15, z, 0.68, 26, 0.864, 0.128, bronze, 0.002);
    for (const [dz, r] of [
      [-5, 4.7],
      [5, 3.3],
    ]) {
      mesh(
        tube,
        charcoal,
        back - sign * 8.58,
        z + dz,
        0.928,
        r / unit,
        0.004,
        r / unit,
      ).rotation.z = Math.PI / 2;
      mesh(
        tube,
        bronze,
        back - sign * 8.99,
        z + dz,
        0.928,
        (r - 0.26) / unit,
        0.005,
        (r - 0.26) / unit,
      ).rotation.z = Math.PI / 2;
    }
    porcelain(
      x,
      z,
      [
        [1, 1, 0.153],
        [18, 10, 0.153],
        [25, 15, 0.175],
        [31, 19, 0.226],
        [34, 21, 0.29],
        [34.8, 21.7, 0.382],
        [34.4, 21.5, 0.394],
        [33, 20, 0.401],
        [1, 1, 0.401],
      ],
      0.83,
      porcelainGlaze,
    );
    porcelain(
      x,
      z,
      [
        [1, 1, 0.408],
        [32, 20, 0.408],
        [34, 21, 0.417],
        [34, 21, 0.429],
        [33, 20, 0.434],
        [1, 1, 0.434],
      ],
      0.83,
      white,
    );
    porcelain(
      x,
      z,
      [
        [1, 1, 0.439],
        [33, 20, 0.439],
        [34.8, 21.8, 0.446],
        [34, 21.5, 0.461],
        [31, 19, 0.467],
        [0, 0, 0.468],
      ],
      0.83,
      porcelainGlaze,
    );
    box(back - sign * 10, z, 9, 25, 0.389, 0.059, white, 0.019);
  }
  for (const [x, z] of [
    [736, 997],
    [736, 1073],
    [1121, 1033],
  ]) {
    const side = x === 736;
    // Local horizontal axis along the wall, depth towards the visitor.
    const pos = (u: number, v: number) =>
      [x + (side ? v : u), z + (side ? u : -v)] as const;
    function slab(
      u: number,
      v: number,
      w: number,
      d: number,
      y: number,
      h: number,
      m: T.Material,
      r = 0,
    ) {
      const [a, b] = pos(u, v);
      return box(a, b, side ? d : w, side ? w : d, y, h, m, r);
    }
    const width = side ? 76 : 94;
    slab(0, 0, width - 1, 54, 0.222, 0.507, nut, 0.007);
    for (const h of [0.223, 0.476]) {
      slab(0, 27, width - 2, 2, h, 0.239, oak, 0.004);
      for (let i = 0; i < width - 3; i += 2.45)
        slab(i - width / 2 + 2, 28, 1.96, 1.54, h, 0.239, oak, 0.005);
      slab(0, 29, width * 0.41, 1.3, h + 0.21, 0.007, bronze, 0.002);
    }
    slab(0, 0, width, 59, 0.73, 0.027, stone, 0.005);
    const [cx, cz] = pos(0, 4);
    const bowl: [number, number, number][] = [
      [1, 1, 0.757],
      [18, 12, 0.757],
      [21.5, 15, 0.769],
      [24, 18, 0.812],
      [25.6, 19.5, 0.876],
      [25.4, 19.3, 0.881],
      [24.4, 18.3, 0.882],
      [23.9, 17.8, 0.877],
      [22.6, 16.9, 0.825],
      [20, 15, 0.805],
      [16, 12, 0.794],
      [10, 7, 0.789],
      [3.3, 3.1, 0.784],
      [2.65, 2.6, 0.781],
      [2.5, 2.5, 0.764],
    ];
    porcelain(
      cx,
      cz,
      side ? bowl.map(([a, b, h]) => [b, a, h]) : bowl,
      0.74,
      porcelainGlaze,
    );
    disc(cx, cz, 3.23, 0.777, 0.006, bronze);
    disc(cx, cz, 2.96, 0.783, 0.002, charcoal);
    disc(cx, cz, 2.61, 0.785, 0.004, bronze);
    const [tx, tz] = pos(0, -20);
    disc(tx, tz, 3.1, 0.756, 0.009, bronze);
    disc(tx, tz, 2.39, 0.765, 0.127, bronze);
    disc(tx, tz, 1.97, 0.892, 0.004, charcoal);
    disc(tx, tz, 2.34, 0.896, 0.029, bronze);
    slab(-3, -20, 9, 1.35, 0.917, 0.009, bronze, 0.004);
    const path = new T.CatmullRomCurve3(
      [
        [0, 0.923],
        [0, 1.015],
        [1.3, 1.044],
        [4.4, 1.057],
        [13.2, 1.057],
        [16.4, 1.04],
        [17.5, 1.008],
      ].map(
        ([v, h]) => new T.Vector3(side ? v / unit : 0, h, side ? 0 : -v / unit),
      ),
    );
    mesh(new T.TubeGeometry(path, 42, 0.0125, 24, false), bronze, tx, tz, 0);
    disc(...pos(0, -2.5), 1.42, 1.001, 0.008, bronze);
    disc(...pos(0, -2.5), 1.16, 0.999, 0.002, charcoal);
    for (const [offset, w, m] of [
      [-27, 34, bronze],
      [-25.8, 33, mirror],
    ] as const) {
      const [a, b] = pos(0, offset);
      mesh(
        tube,
        m,
        a,
        b,
        1.53,
        side ? 0.427 - (34 - w) * 0.009 : w / unit,
        0.017,
        side ? w / unit : 0.427 - (34 - w) * 0.009,
      ).rotation.set(side ? 0 : Math.PI / 2, 0, side ? Math.PI / 2 : 0);
    }
    const [dx, dz] = pos(-width * 0.39, -9);
    disc(dx, dz, 4.7, 0.757, 0.128, nut);
    disc(dx, dz, 4.77, 0.784, 0.063, linen);
    disc(dx, dz, 2.3, 0.885, 0.02, bronze);
    disc(dx, dz, 0.85, 0.905, 0.025, bronze);
    slab(-width * 0.39, -6, 1.35, 7, 0.927, 0.008, bronze, 0.003);
    if (!side || z === 1073) plant(...pos(width * 0.39, -12), 0.758, 0.32);
  }
  porcelain(
    941,
    1196,
    [
      [1, 1, 0.015],
      [34, 77, 0.015],
      [38, 83, 0.056],
      [43, 86, 0.536],
      [43, 86, 0.554],
      [42, 85, 0.562],
      [36, 77, 0.562],
      [35, 76, 0.549],
      [32, 70, 0.277],
      [29, 64, 0.188],
      [25, 60, 0.159],
      [0, 0, 0.15],
    ],
    0.48,
    porcelainGlaze,
  );
  disc(941, 1142, 4.5, 0.157, 0.009, bronze);
  mixer(941, 1277, 0.56);
  for (const [x, z, d] of [
    [758, 1234, 108],
    [1252, 982, 160],
  ]) {
    box(x, z, 98, d, 0.012, 0.043, white);
    box(x + (x === 758 ? 50 : -50), z + 21, 2, d - 42, 0.05, 2.1, glass);
    const glassEdge = x + (x === 758 ? 50 : -50);
    box(glassEdge, z + 21, 2.2, d - 42, 0.053, 0.012, bronze);
    box(glassEdge, z + 21, 1.8, d - 42, 2.143, 0.01, bronze);
    box(glassEdge, z - d / 2 + 42, 1.6, 1.6, 0.053, 2.096, bronze);
    box(x, z + d / 2 - 13, 72, 5, 0.056, 0.003, charcoal);
    box(x, z + d / 2 - 13, 71, 4, 0.059, 0.002, bronze);
    const sx = x === 758 ? x - 39 : x + 39;
    const s = x === 758 ? 1 : -1;
    disc(sx, z, 1.36, 0.995, 1.18, bronze);
    disc(sx + s * 29, z, 16, 2.137, 0.023, bronze);
    disc(sx + s * 29, z, 15.2, 2.134, 0.003, charcoal);
    for (let i = 0; i < 50; i++) {
      const r = Math.sqrt(i) * 1.96;
      disc(
        sx + s * 29 + Math.sin(i * 2.4) * r,
        z + Math.cos(i * 2.4) * r,
        0.39,
        2.131,
        0.004,
        bronze,
      );
    }
    box(sx + 14 * s, z, 30, 2.6, 2.157, 0.022, bronze, 0.01);
    for (const o of [-11, 11]) {
      mesh(
        tube,
        bronze,
        sx - 4 * s,
        z + o,
        1.008,
        0.022,
        0.088,
        0.022,
      ).rotation.z = Math.PI / 2;
      mesh(
        tube,
        bronze,
        sx - 8 * s,
        z + o,
        1.008,
        0.039,
        0.008,
        0.039,
      ).rotation.z = Math.PI / 2;
    }
    box(sx - 8 * s, z, 19, 3, 2.091, 0.021, bronze, 0.005);
    mesh(tube, bronze, sx, z, 1.008, 0.022, 0.26, 0.022).rotation.x =
      Math.PI / 2;
    const hose = new T.CatmullRomCurve3(
      [
        [0, 1.002, -6],
        [5, 0.481, -4],
        [7, 0.467, 14],
        [6, 0.91, 23],
        [6, 1.286, 19],
      ].map(([u, h, v]) => new T.Vector3((s * u) / unit, h, v / unit)),
    );
    mesh(new T.TubeGeometry(hose, 42, 0.007, 12, false), bronze, sx, z, 0);
    disc(sx + s * 6, z + 19, 1.65, 1.28, 0.226, bronze);
    mesh(
      tube,
      bronze,
      sx + s * 6,
      z + 19,
      1.54,
      0.046,
      0.023,
      0.046,
    ).rotation.z = Math.PI / 2;
    box(x, z + d / 2 - 3, 96, 6, 0.05, 2.74, stone);
  }
  // Utility wall. The front faces +X. Lathed profiles are in metres,
  // measured from the enamel panel towards the viewer.
  const chrome = mat("#e0e1e2", undefined, 0.18, 0.89);
  const graphite = mat("#23262a", undefined, 0.22, 0.46);
  const rubber = mat("#43474a"),
    seam = mat("#797b7c");
  const screen = mat("#101417", undefined, 0.11);
  const led = new T.MeshBasicMaterial({ color: "#d4f4ff" });
  const smoked = glass.clone();
  smoked.color.set("#68767d");
  smoked.opacity = 0.46;
  const faceX = 1076;
  function appliance(z: number, dryer: boolean) {
    const axis = 0.421;
    function profile(m: T.Material, points: [number, number][]) {
      const shape = new T.LatheGeometry(
        points.map(([r, d]) => new T.Vector2(r, d)),
        80,
      );
      m.side = T.DoubleSide;
      mesh(shape, m, faceX, z, axis).rotation.z = -Math.PI / 2;
    }
    function dial(
      offset: number,
      height: number,
      radius: number,
      depth: number,
      thickness: number,
      m: T.Material,
    ) {
      mesh(
        tube,
        m,
        faceX + depth * unit,
        z + offset,
        height,
        radius,
        thickness,
        radius,
      ).rotation.z = -Math.PI / 2;
    }
    box(1037, z, 67, 68, 0.004, 0.046, graphite);
    box(1039, z, 74, 72, 0.032, 0.819, ceramic, 0.013);
    box(1076, z, 0.6, 71.5, 0.714, 0.003, seam);
    box(1076, z, 0.6, 71.5, 0.719, 0.12, ceramic, 0.002);
    // Recessed drum, gasket, rolled metal rim and convex smoked glass.
    profile(screen, [
      [0, 0.003],
      [0.195, 0.003],
      [0.212, 0.014],
    ]);
    profile(rubber, [
      [0.128, 0.004],
      [0.149, 0.021],
      [0.157, 0.013],
      [0.166, 0.026],
      [0.185, 0.036],
    ]);
    profile(dryer ? graphite : chrome, [
      [0.199, 0.025],
      [0.219, 0.004],
      [0.232, 0.008],
      [0.235, 0.035],
      [0.232, 0.052],
      [0.225, 0.059],
      [0.211, 0.059],
    ]);
    profile(graphite, [
      [0.224, 0.043],
      [0.218, 0.06],
      [0.188, 0.064],
      [0.173, 0.058],
      [0.164, 0.036],
      [0.161, 0.021],
    ]);
    profile(chrome, [
      [0.171, 0.051],
      [0.174, 0.058],
      [0.177, 0.059],
      [0.179, 0.055],
    ]);
    profile(smoked, [
      [0, 0.074],
      [0.075, 0.072],
      [0.13, 0.067],
      [0.161, 0.055],
      [0.168, 0.045],
    ]);
    for (let i = 0; i < 3; i++) {
      const a = (2 * i * Math.PI) / 3 + 0.6;
      box(
        faceX + 1.6,
        z + 12.6 * Math.sin(a),
        1.2,
        9,
        axis + 0.105 * Math.cos(a) - 0.009,
        0.018,
        chrome,
        0.004,
      ).rotation.x = a;
    }
    // Control drawer, programme selector and a seven segment timer.
    box(faceX + 0.4, z + 23.8, 0.7, 22, 0.735, 0.095, seam, 0.003);
    box(faceX + 0.7, z + 23.8, 0.8, 21.5, 0.738, 0.089, white, 0.003);
    box(faceX + 1, z + 24, 0.4, 17, 0.742, 0.011, graphite, 0.001);
    box(faceX + 1.1, z + 24, 0.5, 17, 0.755, 0.005, chrome);
    dial(3.2, 0.781, 0.045, 0.008, 0.01, graphite);
    dial(3.2, 0.781, 0.04, 0.019, 0.022, chrome);
    dial(3.2, 0.781, 0.034, 0.03, 0.004, ceramic);
    box(faceX + 4, 3.2 + z, 0.22, 0.45, 0.802, 0.011, graphite);
    for (let i = 0; i < 13; i++) {
      const a = (i - 6) * 0.3;
      dial(
        3.2 + 6.6 * Math.sin(a),
        0.781 + 0.054 * Math.cos(a),
        0.0017,
        0.004,
        0.002,
        i === 6 ? led : seam,
      );
    }
    box(faceX + 0.55, z - 20.5, 1.1, 28.5, 0.735, 0.095, screen, 0.004);
    const digits = dryer
      ? ["bc", "abged", "abcdef"]
      : ["abged", "fgbc", "abcdef"];
    digits.forEach((segments, k) => {
      const mid = z - 16 - k * 3.1 - (k > 0 ? 0.94 : 0);
      for (const s of segments) {
        const horizontal = "adg".includes(s);
        const side = horizontal ? 0 : "bc".includes(s) ? -1 : 1;
        const dy =
          s === "g"
            ? 0
            : s === "a"
              ? 2
              : s === "d"
                ? -2
                : "bf".includes(s)
                  ? 1
                  : -1;
        box(
          faceX + 1.16,
          mid + side,
          0.12,
          horizontal ? 1.77 : 0.24,
          0.794 + dy * 0.008 - (horizontal ? 0.001 : 0.007),
          horizontal ? 0.002 : 0.014,
          led,
        );
      }
    });
    for (const h of [0.786, 0.802]) dial(-18, h, 0.0015, 0.01, 0.001, led);
    for (let i = 0; i < 5; i++) {
      box(faceX + 1.14, z - 10 - i * 5.2, 0.12, 2.4, 0.751, 0.002, seam);
      dial(-10 - i * 5.2, 0.762, 0.0019, 0.01, 0.001, i === 2 ? led : chrome);
    }
    if (dryer) {
      box(faceX + 0.2, z, 0.63, 70, 0.043, 0.003, seam);
      for (let i = 0; i < 7; i++)
        box(
          faceX + 0.5,
          z + 15,
          0.7,
          32,
          0.065 + i * 0.009,
          0.004,
          rubber,
          0.001,
        );
      box(faceX + 0.35, z, 0.5, 70, 0.145, 0.003, seam);
    } else {
      dial(-26, 0.105, 0.055, 0.003, 0.003, seam);
      dial(-26, 0.105, 0.052, 0.006, 0.003, ceramic);
      box(faceX + 0.6, z - 26, 0.6, 3, 0.145, 0.005, seam);
    }
  }
  appliance(1248, false);
  appliance(1173, true);
  box(1041, 1182, 84, 211, 0.866, 0.036, oak, 0.005);
  box(1038, 1106, 76, 57, 0.009, 0.854, oak, 0.004);
  box(1077, 1106, 2, 56, 0.061, 0.799, moss, 0.004);
  box(1079, 1106, 3, 21, 0.807, 0.009, brass, 0.004);
  for (const z of [1112, 1182, 1252]) {
    box(1021, z, 43, 69.8, 1.62, 1.14, oak, 0.004);
    box(1044, z, 3, 69, 1.59, 1.17, moss, 0.004);
    box(1046, z, 2, 20, 1.605, 0.008, brass, 0.003);
  }
  box(1037, 1182, 2, 200, 1.614, 0.008, glow);
  plant(1044, 1110, 0.902, 0.46);
  for (const [j, z] of [1150, 1170].entries()) {
    disc(1041, z, 7, 0.903, 0.153, j ? ceramic : nut);
    disc(1041, z, 7.3, 1.056, 0.016, oak);
    disc(1041, z, 2, 1.072, 0.013, brass);
  }
  // Doubled fabric edges, recessed folds, stitching and a little variation.
  for (const [i, fabric] of [cream, moss, flax].entries()) {
    const x = 1046 + i * 0.8,
      z = 1235 - i * 1.6,
      base = 0.903 + 0.073 * i;
    for (let j = 0; j < 2; j++) {
      const y = base + 0.035 * j;
      box(x, z, 41 - j, 55 - i * 0.8, y, 0.038, fabric, 0.017);
      box(
        x + 20.4 - j * 0.5,
        z,
        0.45,
        51 - i * 0.8,
        y + 0.016,
        0.006,
        fabric,
        0.0015,
      );
      for (const dz of [17, 19])
        box(
          x + 20.45 - j * 0.5,
          z + dz,
          0.45,
          0.78,
          y + 0.008,
          0.023,
          linen,
          0.001,
        );
    }
    mesh(
      tube,
      fabric,
      x,
      z - 25.8,
      base + 0.037,
      0.036,
      0.303,
      0.036,
    ).rotation.z = Math.PI / 2;
  }
  parent = roof;
  for (const [x, z] of [
    [560, 808],
    [824, 808],
    [1130, 808],
    [1398, 1000],
    [1398, 1205],
    [1621, 1095],
    [1189, 1183],
    [1128, 965],
    [853, 1042],
    [853, 1192],
    [478, 583],
    [811, 540],
    [1160, 540],
    [532, 1083],
    [1821, 1111],
    [1958, 1105],
  ]) {
    disc(x, z, 7.3, 2.787, 0.016, stone);
    disc(x, z, 5.9, 2.785, 0.006, brass);
    disc(x, z, 5.2, 2.784, 0.004, glow);
  }
  parent = contents;
  // Batch identical elements in their respective visibility groups.
  for (const group of [roof, shell, contents]) {
    const batches = new Map<string, T.Mesh[]>();
    for (const child of group.children as T.Mesh[]) {
      const key = child.geometry.id + ":" + (child.material as T.Material).uuid;
      if (!batches.has(key)) batches.set(key, []);
      batches.get(key)!.push(child);
    }
    for (const list of batches.values()) {
      if (list.length < 2) continue;
      const first = list[0],
        batch = new T.InstancedMesh(
          first.geometry,
          first.material,
          list.length,
        );
      list.forEach((o, i) => {
        o.updateMatrix();
        batch.setMatrixAt(i, o.matrix);
        group.remove(o);
      });
      batch.castShadow = first.castShadow;
      batch.receiveShadow = true;
      group.add(batch);
    }
  }
  return { roof, shell, textures, cutaways };
}
