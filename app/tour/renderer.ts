import * as T from "three";
import { roomPanorama } from "./panorama";
import {
  rooms,
  roomCenters,
  eyeHeight,
  X,
  Z,
  unit,
  tourTargets,
  pickRoom,
  planDepth,
  planWidth,
} from "./plan";

export function startTour(
  canvas: HTMLCanvasElement,
  onRoom: (i: number) => void,
  enter: (i: number) => void,
  positionMarkers: (markers: Marker[], yaw: number) => void,
  showFailure: (failed: boolean) => void,
  positionRooms: (points: { left: number; top: number }[]) => void,
) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
  });
  const camera = new T.PerspectiveCamera(90, 1, 0.028, 100);
  const top = new T.OrthographicCamera(-10, 10, 8, -8, 0.1, 80);
  // The cutaway is rendered from a fixed vertical axis. Rotate the camera
  // around that axis, with the baked light and perspective from Unreal.
  const section = new T.Scene();
  const surface = new T.Mesh(
    new T.PlaneGeometry(planWidth / unit, planDepth / unit),
    new T.MeshBasicMaterial({ toneMapped: false }),
  );
  surface.rotation.x = -Math.PI / 2;
  section.add(surface);
  let sectionRequested = false,
    sectionFailed = false;
  function loadSection() {
    if (sectionRequested) return;
    sectionRequested = true;
    new T.TextureLoader().load(
      "/master-120/rooms/section.webp",
      (texture) => {
        if (dead) {
          texture.dispose();
          return;
        }
        texture.colorSpace = T.SRGBColorSpace;
        texture.anisotropy = Math.min(
          8,
          renderer.capabilities.getMaxAnisotropy(),
        );
        surface.material.map = texture;
        redraw();
      },
      undefined,
      () => {
        sectionFailed = true;
        redraw();
      },
    );
  }
  let frame = 0,
    dead = false,
    dirty = true,
    mapOpen = false,
    last = 0,
    overview = false,
    orbit = 0,
    zoom = 1,
    selected = -1;
  let x = 0,
    z = 0,
    yaw = 0,
    pitch = 0;
  const keys = new Set<string>();
  function redraw() {
    if (!dead && !frame) frame = requestAnimationFrame(render);
  }
  const panorama = roomPanorama(redraw);
  function mapVisible(open: boolean) {
    mapOpen = open;
    redraw();
  }
  function loadError() {
    canvas.removeAttribute("aria-busy");
    canvas.dataset.view = "error";
    renderer.clear();
    showFailure(true);
  }
  function retry() {
    showFailure(false);
    if (overview) {
      sectionRequested = false;
      sectionFailed = false;
      loadSection();
    } else panorama.retry(selected);
    redraw();
  }
  const size = () => {
    dirty = true;
    redraw();
  };
  const observer = new ResizeObserver(size);
  observer.observe(canvas);
  function setOverview(next: boolean) {
    overview = next;
    showFailure(false);
    if (next) {
      loadSection();
      resetPlan();
    }
    keys.clear();
    redraw();
  }
  function resetPlan() {
    orbit = canvas.clientWidth < canvas.clientHeight ? Math.PI / 2 : 0;
    zoom = 1;
    redraw();
  }
  function go(i: number) {
    const [, a, b, c, d] = rooms[i];
    x = a;
    z = b;
    yaw = Math.atan2(c - a, b - d);
    pitch = [
      -0.12, -0.32, -0.37, -0.35, -0.35, -0.35, -0.42, -0.47, -0.165, -0.08,
      -0.155, -0.408,
    ][i];
    showFailure(false);
    selected = i;
    onRoom(i);
    redraw();
  }
  function render(t: number) {
    frame = 0;
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (dead || !w || !h) return;
    const dt = Math.min(0.07, (t - last) / 1000);
    last = t;
    if (dirty) {
      renderer.setPixelRatio(
        Math.min(window.devicePixelRatio, 1.75, Math.sqrt(2300000 / (w * h))),
      );
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      // Vertical FOV. Open a little on phones, limit stretching on ultrawide screens.
      camera.fov = T.MathUtils.clamp(
        90 - 12 * Math.log2(camera.aspect / 1.6),
        78,
        100,
      );
      camera.updateProjectionMatrix();
      dirty = false;
    }
    const key = (s: string) => Number(keys.has(s));
    const turn = key("arrowright") - key("arrowleft");
    const forward = key("arrowup") - key("arrowdown");
    if (overview) {
      orbit += turn * dt;
      zoom = T.MathUtils.clamp(zoom + forward * dt * 1.35, 0.36, 2.5);
      // Fit once to the starting orientation. Turning must never change scale.
      const horizontal = w >= h;
      const scale = Math.min(
        (w - 32) / (horizontal ? planWidth : planDepth),
        Math.max(h * 0.55, h - 164) / (horizontal ? planDepth : planWidth),
      );
      const half = h / (2 * unit * scale * zoom);
      top.left = (-half * w) / h;
      top.right = -top.left;
      top.top = half;
      top.bottom = -half;
      top.updateProjectionMatrix();
      top.position.set(0, 26, 0);
      top.up.set(-Math.sin(orbit), 0, -Math.cos(orbit));
      top.lookAt(0, 0, 0);
      top.updateMatrixWorld();
      if (sectionFailed) return loadError();
      if (!surface.material.map) {
        canvas.setAttribute("aria-busy", "true");
        return;
      }
      positionRooms(
        roomCenters.map(({ x, z }) => {
          const p = new T.Vector3(X(x), 0, Z(z)).project(top);
          return { left: (w * (1 + p.x)) / 2, top: (h * (1 - p.y)) / 2 };
        }),
      );
    } else {
      yaw += turn * dt * 1.65;
      pitch = T.MathUtils.clamp(pitch + forward * dt * 1.1, -1.27, 1.18);
      camera.position.set(X(x), eyeHeight(selected), Z(z));
      camera.rotation.set(pitch, -yaw, 0, "YXZ");
      camera.updateMatrixWorld();
      panorama.request(selected);
      if (panorama.failed(selected)) return loadError();
      if (!panorama.ready(selected)) {
        canvas.setAttribute("aria-busy", "true");
        return;
      }
      positionMarkers(projectExits(selected, camera, w, h, mapOpen), yaw);
    }
    canvas.removeAttribute("aria-busy");
    if (overview) renderer.render(section, top);
    else panorama.paint(renderer, camera, selected);
    const next = overview ? "plan" : "panorama-" + selected;
    if (canvas.dataset.view !== next) {
      if (
        !overview &&
        canvas.dataset.view &&
        !window.matchMedia("(prefers-reduced-motion: reduce)").matches
      )
        canvas.animate([{ opacity: 0.55 }, { opacity: 1 }], {
          duration: 225,
          easing: "ease-out",
        });
      canvas.dataset.view = next;
    }
    if (keys.size) redraw();
  }
  let drag: {
    x: number;
    y: number;
    start: number;
    startY: number;
    moved: boolean;
  } | null = null;
  const down = (e: PointerEvent) => {
    if (e.button !== 0 || !e.isPrimary) return;
    canvas.setPointerCapture(e.pointerId);
    drag = {
      x: e.clientX,
      y: e.clientY,
      start: e.clientX,
      startY: e.clientY,
      moved: false,
    };
  };
  const move = (e: PointerEvent) => {
    if (!drag || !canvas.hasPointerCapture(e.pointerId)) return;
    const dx = e.clientX - drag.x,
      dy = e.clientY - drag.y;
    drag.moved ||=
      Math.hypot(drag.start - e.clientX, drag.startY - e.clientY) > 7;
    drag.x = e.clientX;
    drag.y = e.clientY;
    if (overview) orbit -= dx * 0.008;
    else {
      yaw -= dx * 0.005;
      pitch = T.MathUtils.clamp(pitch + dy * 0.004, -1.27, 1.18);
    }
    redraw();
  };
  const up = (e: PointerEvent) => {
    if (!drag) return;
    if (overview && !drag.moved && canvas.dataset.view === "plan") {
      const b = canvas.getBoundingClientRect();
      const ray = new T.Raycaster();
      ray.setFromCamera(
        new T.Vector2(
          ((e.clientX - b.left) / b.width) * 2 - 1,
          1 - (2 * (e.clientY - b.top)) / b.height,
        ),
        top,
      );
      const p = ray.ray.intersectPlane(
        new T.Plane(new T.Vector3(0, 1, 0), 0),
        new T.Vector3(),
      );
      if (p) {
        const i = pickRoom(p.x * unit + 1162, p.z * unit + 806);
        if (i >= 0) enter(i);
      }
    }
    drag = null;
  };
  const cancel = () => {
    drag = null;
  };
  const release = new Map<string, number>();
  const stop = () => {
    keys.clear();
    release.forEach((timer) => clearTimeout(timer));
    release.clear();
  };
  // Keep a short tap useful even when it begins and ends between frames.
  function tap(key: string, held: boolean) {
    clearTimeout(release.get(key));
    if (held) press(key, true);
    else
      release.set(
        key,
        window.setTimeout(() => press(key, false), 85),
      );
  }
  function press(key: string, held: boolean) {
    if (held) {
      if (!keys.size) last = performance.now();
      keys.add(key);
      redraw();
    } else keys.delete(key);
  }
  const keyboard = (e: KeyboardEvent) => {
    const key = e.key.toLowerCase();
    if (
      e.ctrlKey ||
      e.altKey ||
      e.metaKey ||
      !["arrowup", "arrowdown", "arrowleft", "arrowright"].includes(key)
    )
      return;
    e.preventDefault();
    press(key, e.type === "keydown");
  };
  canvas.addEventListener("pointerdown", down);
  canvas.addEventListener("pointermove", move);
  canvas.addEventListener("pointerup", up);
  canvas.addEventListener("lostpointercapture", cancel);
  window.addEventListener("keydown", keyboard);
  window.addEventListener("keyup", keyboard);
  window.addEventListener("blur", stop);
  function dispose() {
    stop();
    dead = true;
    cancelAnimationFrame(frame);
    observer.disconnect();
    window.removeEventListener("keydown", keyboard);
    window.removeEventListener("keyup", keyboard);
    window.removeEventListener("blur", stop);
    canvas.removeEventListener("pointerdown", down);
    canvas.removeEventListener("pointermove", move);
    canvas.removeEventListener("pointerup", up);
    canvas.removeEventListener("lostpointercapture", cancel);
    panorama.dispose();
    surface.material.map?.dispose();
    surface.material.dispose();
    surface.geometry.dispose();
    renderer.dispose();
  }
  return { dispose, go, setOverview, retry, press: tap, resetPlan, mapVisible };
}

export type Marker = {
  to: number;
  left: number;
  top: number;
};

function projectExits(
  room: number,
  camera: T.PerspectiveCamera,
  w: number,
  h: number,
  mapOpen: boolean,
): Marker[] {
  // Keep the room bearings stable while panning, in a single row.
  const pitch = camera.rotation.x;
  const focal = h / (2 * Math.tan(T.MathUtils.degToRad(camera.fov) / 2));
  const top = Math.round(h / 2 + focal * Math.tan(pitch + 0.16));
  const perspective =
    (Math.cos(pitch) * Math.cos(0.16)) / Math.cos(pitch + 0.16);
  const gap = w <= 550 ? 82 : 94;
  const row: Marker[] = [];
  for (const { to, x, z } of tourTargets[room]) {
    const p = new T.Vector3(X(x), camera.position.y, Z(z)).project(camera);
    if (p.z < -1 || p.z > 1 || Math.abs(p.x) > 1 || Math.abs(p.y) > 1) continue;
    row.push({
      to,
      left: ((1 + p.x * perspective) * w) / 2,
      top,
    });
  }
  row.sort((a, b) => a.left - b.left);
  const desktop = w >= 1000 && window.innerHeight >= 640;
  const miniWidth =
    mapOpen && desktop
      ? Math.min(
          Math.max(154, Math.min(w * 0.12, 216)),
          window.innerHeight * 0.24,
        )
      : 0;
  // Only separate pins sharing the same opening. Never pull a destination
  // away from its bearing to make space for the minimap or screen edge.
  const groups: { start: number; count: number; anchor: number }[] = [];
  row.forEach((point, i) => {
    let group = { start: i, count: 1, anchor: point.left - i * gap };
    while (groups.length && groups[groups.length - 1].anchor > group.anchor) {
      const prev = groups.pop()!;
      group = {
        start: prev.start,
        count: prev.count + group.count,
        anchor:
          (prev.anchor * prev.count + group.anchor * group.count) /
          (prev.count + group.count),
      };
    }
    groups.push(group);
  });
  for (const { start, count, anchor } of groups) {
    for (let i = start; i < start + count; i++)
      row[i].left = Math.round(anchor + i * gap);
  }
  return row.filter(({ left, top, to }) => {
    const margin = to === 11 ? 67 : w <= 550 ? 40 : 46;
    if (left < margin || left > w - margin) return false;
    if (top < 36 || top > h - (desktop ? 204 : 150)) return false;
    if (top < 96 && left < 240) return false;
    if (!desktop && left > w - 145 && top > h - 202) return false;
    return (
      !miniWidth ||
      left < w - miniWidth - 20 - margin ||
      top < h - 262 - (miniWidth * 2013) / 1053
    );
  });
}
