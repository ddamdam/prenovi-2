import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { buildModel } from "./architecture";
import { models, starter87, type Model } from "./houseModels";
import { plotFrame } from "./plotRoof";
import { movePlotRect, type Parcel, type XY } from "./plotGeometry";

// Same openings as the bespoke STARTER scene, using the lighter shared roof.
const starter: Model = {
  ...starter87,
  top: 5.18,
  height: 2.69,
  door: 0.5,
  deck: [6.21, 0, 0],
  front: [
    [-3.97, 0.98, 0.46, 2.2, 1],
    [0.5, 1.08, 0, 2.2, 0],
    [4.66, 2.16, 1.02, 2.2, 2],
  ],
  rear: [
    [-1.16, 2.38, 0.46, 2.2, 1],
    [1.61, 0.98, 0.46, 2.2, 1],
  ],
  left: [[-2.55, 2.12, 0.46, 2.2, 2]],
  right: [[1.84, 3.04, 0, 2.2, 2]],
};

function houseGeometry(model: Model, redraw: () => void) {
  const house = new T.Group();
  const cube = new T.BoxGeometry();
  const material = (color: number) => new T.MeshStandardMaterial({ color });
  const loader = new T.TextureLoader();
  function finish(color: number, url: string) {
    const surface = material(color);
    surface.map = loader.load(url, redraw, undefined, () => {
      surface.map?.dispose();
      surface.map = null;
      surface.needsUpdate = true;
      redraw();
    });
    surface.map.colorSpace = T.SRGBColorSpace;
    return surface;
  }
  const tools: Parameters<typeof buildModel>[1] = {
    group(x, z, angle = 0) {
      const facade = new T.Group();
      facade.rotation.y = T.MathUtils.degToRad(angle);
      facade.position.set(x, 0, z);
      house.add(facade);
      return facade;
    },
    insert(parent, geometry, material, pos) {
      const mesh = new T.Mesh(geometry, material);
      mesh.position.set(...pos);
      mesh.castShadow = mesh.receiveShadow = true;
      parent.add(mesh);
      return mesh;
    },
    box(material, size, pos, parent = house) {
      const mesh = tools.insert(parent, cube, material, pos);
      mesh.scale.set(...size);
      return mesh;
    },
    texture(draw) {
      const surface = document.createElement("canvas");
      surface.width = surface.height = 512;
      draw(surface.getContext("2d")!);
      const map = new T.CanvasTexture(surface);
      map.wrapS = map.wrapT = T.RepeatWrapping;
      map.colorSpace = T.SRGBColorSpace;
      return map;
    },
    roof: material(0x51535a),
    plaster: finish(0xfffdf7, "/landscape/white_stucco_02_diff_1k.jpg"),
    frames: material(0x313336),
    pane: finish(0x899aa1, "/home-4.webp"),
    dark: material(0x202323),
    gutter: material(0x303131),
    entry: finish(0xffd5ac, "/landscape/oak-120.jpg"),
    trim: material(0x333333),
    silver: material(0xd0cdc9),
    stone: material(0x81796a),
    warm: material(0xd1965f),
  };
  buildModel(model, tools)(model.style === "gable" ? "tile" : "seam", false);
  return house;
}

// Both ULDK polygons and WMS pixels use PUWG 1992. In Three.js X goes east,
// Z goes south and Y is height, 1 unit = 1 metre. No Web Mercator rescaling.
function groundImage(parcel: Parcel, [cx, cy]: XY, side: number) {
  const size = 1536;
  const surface = document.createElement("canvas");
  surface.width = surface.height = size;
  const ctx = surface.getContext("2d")!;
  const half = side / 2;
  const path = new Path2D();
  for (const ring of parcel.rings) {
    ring.forEach(([x, y], i) => {
      const u = size * (0.5 + (x - cx) / side);
      const v = size * (0.5 - (y - cy) / side);
      if (i) path.lineTo(u, v);
      else path.moveTo(u, v);
    });
    path.closePath();
  }
  const outside = new Path2D(path);
  outside.rect(0, 0, size, size);
  const texture = new T.CanvasTexture(surface);
  texture.colorSpace = T.SRGBColorSpace;
  function paint(photo?: ImageBitmap) {
    if (photo) ctx.drawImage(photo, 0, 0, size, size);
    else {
      ctx.fillStyle = "#bbc9af";
      ctx.fillRect(0, 0, size, size);
      ctx.fillStyle = "#a9b79e";
      for (let d = 0; d < size; d += (size * 5) / side) {
        ctx.fillRect(d, 0, 1, size);
        ctx.fillRect(0, d, size, 1);
      }
    }
    ctx.fillStyle = "rgba(10,36,32,.32)";
    ctx.fill(outside, "evenodd");
    ctx.lineJoin = "round";
    ctx.strokeStyle = "#1820179c";
    ctx.lineWidth = Math.max(3, (size * 0.3) / side);
    ctx.stroke(path);
    ctx.strokeStyle = "#ffda72";
    ctx.lineWidth = Math.max(2, (size * 0.19) / side);
    ctx.stroke(path);
    texture.needsUpdate = true;
  }
  paint();
  async function load(signal: AbortSignal, high = true): Promise<void> {
    const params = new URLSearchParams({
      SERVICE: "WMS",
      VERSION: "1.1.1",
      REQUEST: "GetMap",
      LAYERS: "Raster",
      STYLES: "",
      SRS: "EPSG:2180",
      BBOX: [cx - half, cy - half, cx + half, cy + half].join(","),
      WIDTH: String(size),
      HEIGHT: String(size),
      FORMAT: "image/jpeg",
    });
    const service = high ? "HighResolution" : "StandardResolution";
    try {
      const res = await fetch(
        "https://mapy.geoportal.gov.pl/wss/service/PZGIK/ORTO/WMS/" +
          service +
          "?" +
          params,
        {
          signal: high
            ? AbortSignal.any([signal, AbortSignal.timeout(5500)])
            : signal,
          credentials: "omit",
          referrerPolicy: "no-referrer",
        },
      );
      if (!res.ok) throw new Error("WMS");
      const photo = await createImageBitmap(await res.blob());
      try {
        if (signal.aborted) return;
        // WMS can respond with a solid JPEG outside coverage, even with HTTP 200.
        const sample = document.createElement("canvas");
        sample.width = sample.height = 16;
        const probe = sample.getContext("2d")!;
        probe.drawImage(photo, 0, 0, 16, 16);
        const pixels = probe.getImageData(0, 0, 16, 16).data;
        let empty = 0;
        for (let i = 0; i < pixels.length; i += 4) {
          const sum = pixels[i] + pixels[i + 1] + pixels[i + 2];
          if (sum < 6 || sum > 759) empty++;
        }
        if (empty > (high ? 12 : 240)) throw new Error("WMS coverage");
        paint(photo);
      } finally {
        photo.close();
      }
    } catch (error) {
      if (!high || signal.aborted) throw error;
      return load(signal, false);
    }
  }
  return { texture, load };
}

export function plotScene(
  canvas: HTMLCanvasElement,
  north: HTMLElement,
  parcel: Parcel,
  slug: string,
  initial: XY[],
  onMap: (loaded: boolean) => void,
  place: (rect: XY[]) => void,
  onLimit: (blocked: boolean) => void,
) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  const scene = new T.Scene();
  scene.background = new T.Color(0xd5ded7);
  const model = slug === "prenovi-87" ? starter : models[slug];
  let disposed = false;
  const house = houseGeometry(model, () => {
    if (!disposed) render();
  });
  const { center: origin, angle } = plotFrame(initial, slug);
  house.rotation.y = angle;
  const radius = Math.max(
    ...parcel.rings[0].map(([x, y]) =>
      Math.hypot(x - origin[0], y - origin[1]),
    ),
  );
  const side = Math.max(142, radius * 4);
  const map = groundImage(parcel, origin, side);
  map.texture.anisotropy = Math.min(
    8,
    renderer.capabilities.getMaxAnisotropy(),
  );
  const plane = new T.PlaneGeometry(side, side);
  const ground = new T.Mesh(
    plane,
    new T.MeshBasicMaterial({ map: map.texture }),
  );
  ground.rotation.x = -Math.PI / 2;
  const shadow = new T.Mesh(
    plane,
    new T.ShadowMaterial({ opacity: 0.45, color: 0x141817 }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.008;
  shadow.receiveShadow = true;
  const sun = new T.DirectionalLight(0xfff2d5, 2.42);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, {
    left: -19,
    right: 19,
    top: 19,
    bottom: -19,
    near: 1,
    far: 90,
  });
  sun.shadow.normalBias = 0.022;
  sun.shadow.bias = -0.0002;
  sun.shadow.radius = 3;
  scene.add(
    ground,
    shadow,
    sun,
    sun.target,
    house,
    new T.HemisphereLight(0xe4efff, 0xf5eddc, 1.76),
  );

  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, side * 3);
  const controls = new OrbitControls(camera, canvas);
  const outline = new T.MeshBasicMaterial({ color: 0xffda72 });
  const guide = new T.Group();
  const w = model.w + 1.8,
    d = model.d + 1.8;
  for (const sign of [-1, 1]) {
    const along = new T.Mesh(new T.BoxGeometry(w, 0.06, 0.18), outline);
    const across = new T.Mesh(new T.BoxGeometry(0.18, 0.06, d), outline);
    along.position.set(0, 0.08, (sign * d) / 2);
    across.position.set((sign * w) / 2, 0.08, 0);
    guide.add(along, across);
  }
  guide.visible = false;
  house.add(guide);
  let current = initial;
  controls.enablePan = false;
  // Orbit in a horizontal circle at a fixed elevation of 38° above the site.
  const polar = T.MathUtils.degToRad(52);
  controls.minPolarAngle = controls.maxPolarAngle = polar;
  controls.rotateSpeed = 0.55;
  controls.zoomSpeed = 0.85;
  const distance = Math.max(80, side);
  let bearing = angle;
  let aspect = 1;
  function render() {
    north.style.transform = "rotate(" + controls.getAzimuthalAngle() + "rad)";
    renderer.render(scene, camera);
  }
  function frame() {
    const span = T.MathUtils.clamp(
      1.48 * radius,
      2.2 * Math.max(model.w, model.d, 14),
      aspect < 1 ? 40 : 58,
    );
    controls.target.copy(house.position).setY(model.top * 0.32);
    camera.zoom = T.MathUtils.clamp(
      1 / Math.max(span / aspect, span * 0.57),
      controls.minZoom,
      controls.maxZoom,
    );
    camera.position
      .setFromSphericalCoords(distance, polar, bearing + 0.53)
      .add(controls.target);
    camera.updateProjectionMatrix();
    controls.update();
    render();
  }
  function position(rect: XY[]) {
    current = rect;
    const pose = plotFrame(rect, slug);
    bearing = pose.angle;
    house.position.set(
      pose.center[0] - origin[0],
      0,
      origin[1] - pose.center[1],
    );
    house.rotation.y = bearing;
    sun.position.copy(house.position).add(new T.Vector3(-16, 23, 12));
    sun.target.position.copy(house.position);
    render();
  }
  function resize() {
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!w || !h) return;
    aspect = w / h;
    renderer.setSize(w, h, false);
    camera.left = -aspect / 2;
    camera.right = aspect / 2;
    camera.top = 0.5;
    camera.bottom = -0.5;
    controls.minZoom = Math.max(aspect, 2) / side;
    controls.maxZoom = Math.min(1, aspect) / 11;
    frame();
  }
  const watcher = new ResizeObserver(resize);
  watcher.observe(canvas);
  controls.addEventListener("change", render);
  resize();
  position(initial);

  // Project relative pointer travel onto the ground. Keep the camera and
  // grab offset fixed, even when grabbing the roof instead of the centre.
  let drag: { id: number; x: number; y: number; rect: XY[] } | null = null;
  let blocked = false;
  function limit(value: boolean) {
    if (value === blocked) return;
    blocked = value;
    outline.color.setHex(value ? 0xff7959 : 0xffda72);
    onLimit(value);
    render();
  }
  function shift(from: XY[], dx: number, dy: number) {
    const { center } = plotFrame(from, slug);
    const scale = 1 / (camera.zoom * canvas.clientHeight);
    const angle = controls.getAzimuthalAngle();
    const right = dx * scale,
      down = (dy * scale) / Math.cos(polar);
    const east = right * Math.cos(angle) + down * Math.sin(angle);
    const north = right * Math.sin(angle) - down * Math.cos(angle);
    const target: XY = [center[0] + east, center[1] + north];
    const next = movePlotRect(parcel, from, target);
    limit(!next);
    if (next) return position(next);
    // Keep the last valid placement even when a fast drag overshoots.
    const start = plotFrame(current, slug).center;
    let lo = 0,
      hi = 1,
      best = current;
    for (let i = 0; i < 10; i++) {
      const t = (lo + hi) / 2;
      const candidate = movePlotRect(parcel, from, [
        start[0] + (target[0] - start[0]) * t,
        start[1] + (target[1] - start[1]) * t,
      ]);
      if (candidate) {
        best = candidate;
        lo = t;
      } else hi = t;
    }
    if (best !== current) position(best);
  }
  function startDrag(e: PointerEvent) {
    if (!guide.visible || !e.isPrimary || e.button !== 0 || drag) return;
    canvas.setPointerCapture(e.pointerId);
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, rect: current };
  }
  function dragHouse(e: PointerEvent) {
    if (!drag || drag.id !== e.pointerId) return;
    const x = e.clientX - drag.x,
      y = e.clientY - drag.y;
    if (Math.hypot(x, y) < 3 && current === drag.rect) return;
    shift(drag.rect, x, y);
  }
  function endDrag(e: PointerEvent) {
    if (!drag || drag.id !== e.pointerId) return;
    const before = drag.rect;
    drag = null;
    if (e.type !== "pointerup") position(before);
    else if (current !== before) place(current);
    limit(false);
  }
  canvas.addEventListener("pointerdown", startDrag);
  canvas.addEventListener("pointermove", dragHouse);
  canvas.addEventListener("pointerup", endDrag);
  canvas.addEventListener("pointercancel", endDrag);
  canvas.addEventListener("lostpointercapture", endDrag);
  let request: AbortController | null = null;
  function load() {
    request?.abort();
    const next = new AbortController();
    request = next;
    map
      .load(AbortSignal.any([next.signal, AbortSignal.timeout(14000)]))
      .then(() => {
        if (!next.signal.aborted) {
          render();
          onMap(true);
        }
      })
      .catch(() => {
        if (!next.signal.aborted) onMap(false);
      });
  }
  load();
  return {
    load,
    frame,
    position,
    edit(active: boolean) {
      if (drag) {
        position(drag.rect);
        drag = null;
      }
      controls.enabled = !active;
      guide.visible = active;
      limit(false);
      render();
    },
    nudge(x: number, y: number) {
      if (!guide.visible || drag) return;
      shift(current, x * 8, y * 8);
      place(current);
    },
    zoom(factor: number) {
      camera.zoom = T.MathUtils.clamp(
        camera.zoom * factor,
        controls.minZoom,
        controls.maxZoom,
      );
      camera.updateProjectionMatrix();
      render();
    },
    orbit(delta: number) {
      controls.rotateLeft(-delta);
    },
    dispose() {
      disposed = true;
      request?.abort();
      watcher.disconnect();
      controls.removeEventListener("change", render);
      controls.dispose();
      canvas.removeEventListener("pointerdown", startDrag);
      canvas.removeEventListener("pointermove", dragHouse);
      canvas.removeEventListener("pointerup", endDrag);
      canvas.removeEventListener("pointercancel", endDrag);
      canvas.removeEventListener("lostpointercapture", endDrag);
      scene.traverse((object) => {
        if (object instanceof T.Mesh) {
          object.geometry.dispose();
          object.material.map?.dispose();
          object.material.dispose();
        }
      });
      sun.shadow.dispose();
      renderer.dispose();
    },
  };
}
