import * as T from "three";

// Unreal looks along +X, with +Y to the right and +Z up. In the web model
// those axes correspond to +X, +Z, +Y. Keep the six faces in capture order.
const axes = [
  [
    [1, 0, 0],
    [0, 0, 1],
    [0, 1, 0],
  ],
  [
    [0, 0, 1],
    [-1, 0, 0],
    [0, 1, 0],
  ],
  [
    [-1, 0, 0],
    [0, 0, -1],
    [0, 1, 0],
  ],
  [
    [0, 0, -1],
    [1, 0, 0],
    [0, 1, 0],
  ],
  [
    [0, 1, 0],
    [0, 0, 1],
    [-1, 0, 0],
  ],
  [
    [0, -1, 0],
    [0, 0, 1],
    [1, 0, 0],
  ],
];

export function roomPanorama(redraw: () => void) {
  const sky = new T.Scene();
  const plane = new T.PlaneGeometry(2.001, 2.001);
  const loader = new T.TextureLoader();
  const faces = axes.map(([dir, r, u]) => {
    const panel = new T.Mesh(
      plane,
      new T.MeshBasicMaterial({ toneMapped: false }),
    );
    const center = new T.Vector3().fromArray(dir);
    panel.position.copy(center);
    panel.quaternion.setFromRotationMatrix(
      new T.Matrix4().makeBasis(
        new T.Vector3().fromArray(r),
        new T.Vector3().fromArray(u),
        center.negate(),
      ),
    );
    sky.add(panel);
    return panel;
  });
  let showing = -1,
    pending = -1,
    generation = 0,
    destroyed = false,
    failed = -1;
  async function request(index: number) {
    if (index === pending || destroyed) return;
    pending = index;
    failed = -1;
    const requestId = ++generation;
    if (showing === index) return;
    const maps = await Promise.all(
      axes.map((_, i) =>
        loader
          .loadAsync(
            "/master-120/panorama/" + index + "-" + i + ".webp" +
              (index === 7 && i < 2 ? "?v=2" : ""),
          )
          .catch(() => null),
      ),
    );
    if (destroyed || requestId !== generation || maps.some((t) => !t)) {
      maps.forEach((t) => t?.dispose());
      if (!destroyed && requestId === generation) {
        failed = index;
        redraw();
      }
      return;
    }
    faces.forEach((face, i) => {
      face.material.map?.dispose();
      const map = maps[i]!;
      map.colorSpace = T.SRGBColorSpace;
      face.material.map = map;
      face.material.needsUpdate = true;
    });
    showing = index;
    failed = -1;
    redraw();
  }
  function paint(
    renderer: T.WebGLRenderer,
    camera: T.PerspectiveCamera,
    index: number,
  ) {
    if (index !== showing) return false;
    sky.position.copy(camera.position);
    renderer.render(sky, camera);
    return true;
  }
  function retry(index: number) {
    if (failed !== index) return;
    pending = -1;
    void request(index);
  }
  function dispose() {
    destroyed = true;
    plane.dispose();
    faces.forEach((o) => {
      o.material.map?.dispose();
      o.material.dispose();
    });
  }
  return {
    request,
    retry,
    paint,
    dispose,
    failed: (i: number) => failed === i,
    ready: (i: number) => showing === i,
  };
}
