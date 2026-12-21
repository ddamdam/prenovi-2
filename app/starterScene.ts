import { orbitLight } from "./orbitLight";
import { landscape, loungers } from "./orbitGarden";
import { starter87 } from "./houseModels";
import { models, buildModel } from "./architecture";
import * as T from "three";

const deg = Math.PI / 180;
const D = starter87.d / 2,
  W = starter87.w / 2,
  ridge = 5.18,
  eave = ridge - D * Math.tan(30 * deg);
type V = [number, number, number];
export type Finish = {
  entry: string;
  gutter: string;
  profile: string;
  cladding: string;
  roof: string;
  plaster: string;
  frames: string;
  deck: string;
};

export function createStarter(canvas: HTMLCanvasElement, slug: string) {
  const m = models[slug];

  const halfW = m ? m.w / 2 : W,
    halfD = m ? m.d / 2 : D,
    door = m?.door ?? 0.5;
  const deckStart = m?.deck ?? [W, -1.89, 0];
  const radius = Math.hypot(halfW, halfD);
  const distance = m ? Math.max(18, 2.4 * radius) : 18.8;
  const plotScale = Math.max(1.09, distance / 16);
  const gardenBehind = deckStart[2] !== 0;
  const roofEdge = !m
    ? "5.18-abs(exterior.z)*.57735"
    : m.style === "gable" || m.style === "barn"
      ? m.top.toFixed(3) +
        "-abs(exterior." +
        (m.style === "gable" ? "z" : "x") +
        ")*" +
        ((m.top - m.height) / (m.style === "gable" ? halfD : halfW)).toFixed(6)
      : m.height.toFixed(3);
  const target = m ? m.top * 0.445 : 2.28;

  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
  });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  renderer.setClearColor(0xdce9f0);

  const scene = new T.Scene();
  scene.fog = new T.Fog(0xe4edf4, 36, 110);
  const camera = new T.PerspectiveCamera(26, 1, 0.25, 125);
  const lighting = orbitLight(renderer, camera);
  let frame = 0;
  function drawScene() {
    // Several textures and pointer events may arrive during one display frame.
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      if (lighting && canvas.width * canvas.height <= 2600000)
        lighting.render(scene);
      else renderer.render(scene, camera);
    });
  }
  const sun = new T.DirectionalLight(0xffebcf, 3.37);
  sun.position.set(18, 14, gardenBehind ? -8 : 8);
  sun.castShadow = true;
  const shadows = window.innerWidth > 850 ? 3072 : 2048;
  sun.shadow.mapSize.set(shadows, shadows);
  Object.assign(sun.shadow.camera, {
    left: -19,
    right: 19,
    top: 16,
    bottom: -16,
    near: 1,
    far: 48,
  });
  sun.shadow.normalBias = 0.014;
  sun.shadow.bias = -0.00015;
  sun.shadow.radius = 3;
  scene.add(sun, new T.HemisphereLight(0xd9e6ff, 0xccc1aa, 1.85));
  const rim = new T.DirectionalLight(0xfff8ec, 0.39);
  rim.position.set(-6, 4, gardenBehind ? 10 : -10);
  scene.add(rim);
  let seed = 807;
  function rand() {
    seed = (1664525 * seed + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const textures: T.Texture[] = [];
  let disposed = false;
  const loader = new T.TextureLoader();
  // Poly Haven CC0. The panorama drives both the horizon and glazing reflections.
  // https://polyhaven.com/a/meadow_2 · https://polyhaven.com/a/grass_ground
  function load(name: string, ready?: (tex: T.Texture) => void) {
    const tex = loader.load("/landscape/" + name, () => {
      if (disposed) return;
      ready?.(tex);
      drawScene();
    });
    tex.colorSpace = T.SRGBColorSpace;
    textures.push(tex);
    return tex;
  }
  const highRes =
    renderer.capabilities.maxTextureSize >= 8192 && window.innerWidth > 850;
  // Use the full panorama only for the horizon and glazing. The rough metal
  // reflection probe needs a much smaller prefiltered radiance map.
  function skylight(panorama: T.Texture) {
    const source = document.createElement("canvas");
    source.width = 512;
    source.height = 256;
    source
      .getContext("2d")!
      .drawImage(panorama.image as HTMLImageElement, 0, 0, 512, 256);
    const env = new T.CanvasTexture(source);
    env.mapping = T.EquirectangularReflectionMapping;
    env.colorSpace = T.SRGBColorSpace;
    textures.push(env);
    for (const finish of [roof, frames, trim]) {
      finish.envMap = env;
      finish.envMapIntensity = 0.47;
      finish.needsUpdate = true;
    }
  }
  const environment = load(
    highRes ? "meadow-8k.webp" : "meadow_2.webp",
    skylight,
  );
  environment.wrapS = T.RepeatWrapping;
  // Timber grain: https://polyhaven.com/a/wood_table_001 (CC0).
  const oak = load("oak-120.jpg");
  oak.wrapS = oak.wrapT = T.RepeatWrapping;
  oak.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());

  const horizon = new T.Mesh(
    new T.SphereGeometry(88, 64, 32),
    new T.MeshBasicMaterial({ map: environment, side: T.BackSide, fog: false }),
  );
  horizon.scale.x = -1;
  scene.add(horizon);
  function texture(draw: (c: CanvasRenderingContext2D) => void) {
    const el = document.createElement("canvas");
    el.width = el.height = 512;
    draw(el.getContext("2d")!);
    const tex = new T.CanvasTexture(el);
    tex.wrapS = tex.wrapT = T.RepeatWrapping;
    tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    tex.colorSpace = T.SRGBColorSpace;
    textures.push(tex);
    return tex;
  }
  function grain(amount: number) {
    return texture((c) => {
      const image = c.createImageData(512, 512);
      for (let j = 0; j < image.data.length; j += 4) {
        const value = 255 - amount * rand();
        image.data.set([value, value, value, 255], j);
      }
      c.putImageData(image, 0, 0);
    });
  }
  const noise = grain(21);
  noise.repeat.set(3, 2);
  // Photogrammetric stucco from Poly Haven, CC0 · https://polyhaven.com/a/white_stucco_02
  const stucco = load("white_stucco_02_diff_1k.jpg");
  const stuccoNormal = load("white_stucco_02_nor_gl_1k.jpg");
  stuccoNormal.colorSpace = T.NoColorSpace;
  for (const image of [stucco, stuccoNormal]) {
    image.wrapS = image.wrapT = T.RepeatWrapping;
    image.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  }
  const interior = loader.load("/home-4.webp", () => {
    if (!disposed) drawScene();
  });
  interior.colorSpace = T.SRGBColorSpace;
  textures.push(interior);
  function mat(color: string, map?: T.Texture) {
    return new T.MeshStandardMaterial({
      color,
      map: map ?? null,
      roughness: 0.82,
    });
  }
  const plaster = mat("#f9f7f2", stucco),
    frames = mat("#3b3d3f"),
    roof = mat("#575757"),
    trim = mat("#464646");
  frames.roughness = 0.38;
  frames.metalness = 0.13;
  trim.roughness = 0.32;
  trim.metalness = 0.26;
  roof.roughness = 0.39;
  roof.metalness = 0.13;
  roof.vertexColors = true;
  plaster.normalMap = stuccoNormal;
  plaster.normalScale.set(0.22, 0.22);
  // Project UVs in metres across wall segments, shade soffits, reveals and plinth.
  const entranceFinish = { value: 0 };
  plaster.onBeforeCompile = (shader) => {
    shader.uniforms.entranceFinish = entranceFinish;
    shader.vertexShader =
      "varying vec3 exterior; varying float inward;\n" +
      shader.vertexShader.replace(
        "#include <uv_vertex>",
        `
      #include <uv_vertex>
      exterior=(modelMatrix*vec4(position,1.)).xyz;
      vec3 n=abs(normalize(mat3(modelMatrix)*normal));
      vec2 uvMeters=vec2(dot(exterior.xz,n.zx),exterior.y);
      vMapUv=uvMeters*.28;
      vNormalMapUv=uvMeters*.59;
      inward=min(${halfW.toFixed(3)}-abs(exterior.x),${halfD.toFixed(3)}-abs(exterior.z));
    `,
      );
    shader.fragmentShader =
      "varying vec3 exterior;varying float inward;uniform float entranceFinish;\n" +
      shader.fragmentShader
        .replace(
          "#include <map_fragment>",
          `
     diffuseColor.rgb*=mix(vec3(.64,.62,.595),texture2D(map,vMapUv).rgb,.45);
     if (entranceFinish > 2.5) {
       float inset = 8.19 - abs(exterior.x) * .89;
       bool upper = exterior.y > 2.72;
       if (exterior.z > 4.93 && abs(exterior.x)<3.05 && exterior.y < inset) {
         vec2 p = exterior.xy / vec2(.295,.076);
         p.x += mod(floor(p.y),2.)*.5;
         float tint = fract(sin(dot(floor(p),vec2(34.23,13.43)))*247.6);
         vec2 joint = abs(fract(p)-.5);
         float mortar = max(smoothstep(.42,.49,joint.y),smoothstep(.475,.499,joint.x));
         vec3 clay = upper ? vec3(.60,.57,.53) : vec3(.155,.15,.15);
         diffuseColor.rgb = mix(clay*(.75+.32*tint),upper ? vec3(.435) : vec3(.32),mortar);
       }
     } else if (entranceFinish > .5 && exterior.z > ${(halfD - 0.22).toFixed(3)} && ${slug === "master-160k" || slug === "prenovi-160" ? "exterior.x > -4.8 && exterior.x < 2.5" : "abs(exterior.x-(" + door.toFixed(3) + "))<1.46"} && exterior.y<2.61) {
       vec2 p=exterior.xy;
       if(entranceFinish>1.5){
         p.y/=.083;
         p.x=p.x/.26+mod(floor(p.y),2.)*.5;
         float tint=fract(sin(dot(floor(p),vec2(34.23,13.43)))*247.6);
         vec2 joint=abs(fract(p)-.5);
         float mortar=smoothstep(.45,.49,joint.y)+smoothstep(.475,.499,joint.x);
         diffuseColor.rgb=mix(vec3(.27,.088,.044)*(.52+.65*tint),vec3(.29,.26,.23),min(1.,mortar));
       } else {
         float detail=1.-smoothstep(.007,.03,fwidth(p.x));
         float grain=sin(128.*p.x+sin(7.*p.x+p.y*2.)*4.);
         float joint=smoothstep(.32,.5,abs(fract(p.x/.094)-.5));
         diffuseColor.rgb=vec3(.32,.171,.098)*(.8+detail*(.052*grain-.45*joint)+.075*sin(floor(p.x/.094)*7.5));
       }
     }
    `,
        )
        .replace(
          "#include <opaque_fragment>",
          `
      float soffit=abs(${roofEdge}-exterior.y);
      float ao=1.-.4*exp(-soffit*7.)-.4*exp(-max(0.,exterior.y)*2.5);
      ao*=1.-.32*smoothstep(.00,.15,inward);
      if(${slug === "master-120"} && exterior.x>8.3 && exterior.x<8.319){
        float distToRake=5.08-abs(exterior.z)*.722-exterior.y;
        ao*=1.-.38*exp(-abs(distToRake)*10.)-.23*exp(-abs(abs(exterior.z)-2.72)*9.);
      }
      outgoingLight*=vec3(1.21,1.21,1.23)*ao;
      // Compress the sunlit stucco highlights, retaining surface detail.
      outgoingLight = outgoingLight/(1.+.21*outgoingLight);
      #include <opaque_fragment>
    `,
        );
  };
  const pane = new T.MeshBasicMaterial();
  pane.onBeforeCompile = (shader) => {
    shader.uniforms.outside = { value: environment };
    shader.uniforms.inside = { value: interior };
    shader.vertexShader =
      "varying vec3 worldPos; varying vec3 normalView; varying vec2 winUV;\n" +
      shader.vertexShader.replace(
        "#include <project_vertex>",
        `
    #include <project_vertex>
    worldPos=(modelMatrix*vec4(position,1.)).xyz;
    normalView=normalize(mat3(modelMatrix)*normal);winUV=uv;
    `,
      );
    shader.fragmentShader =
      "uniform sampler2D outside; uniform sampler2D inside; varying vec3 worldPos; varying vec3 normalView; varying vec2 winUV;\n" +
      shader.fragmentShader.replace(
        "#include <opaque_fragment>",
        `
      vec3 gaze=normalize(worldPos-cameraPosition);
      vec3 reflected=reflect(gaze,normalize(normalView));

      // Environment reflection in world space with a small glazing offset.
      reflected.y+=.043;
      vec3 sky=texture2D(outside, equirectUv(normalize(reflected))).rgb;
      float cosA=abs(dot(gaze,normalize(normalView)));
      float fresnel=.22+.68*pow(1.-cosA,2.4);
      vec2 uv=winUV;
      float pan=dot(gaze,cross(vec3(0.,1.,0.),normalView));
      vec2 parallax=vec2(pan*.26,gaze.y*.21);
      vec2 coord=uv*vec2(.78,.89)+vec2(.11,.06)+parallax;
      bool endWall=${gardenBehind ? "normalView.z<-.9" : "normalView.x>.9"};
      bool highPane=endWall && worldPos.y>${(m?.height ?? eave).toFixed(2)};
      bool bedroom=worldPos.y>3. || (!endWall && worldPos.x<1.);
      if(!endWall) coord.x=1.-coord.x;
      vec3 room=texture2D(inside,clamp(coord,.01,.99)).rgb*vec3(.52,.38,.30);
      float x=uv.x+pan*.067;
      float ripple=x+.005*sin(x*25.)+.002*sin(x*9.+uv.y*4.);
      float folds=.56+.15*sin(ripple*97.)+.09*sin(ripple*73.)+.04*sin(ripple*183.);
      float drape=1.-smoothstep(.0,.015,min(x,1.-x)-.065-uv.y*.026);
      if(bedroom) drape=max(drape,.68+.15*sin(dot(worldPos.xz,abs(normalView.zx))*.9));
      vec3 shade=mix(room,vec3(.41,.37,.31)*folds,drape);
      vec2 edge=min(uv,1.-uv);
      float gasket=1.-.7*exp(-min(edge.x,edge.y)*90.);
      shade*=gasket*(1.-.7*pow(uv.y,5.));
      if(bedroom) shade*=vec3(.66,.73,.8);
      if(highPane) {
        shade=vec3(.043,.029,.023);
        fresnel+=.25;
      }
      outgoingLight=mix(shade,sky*vec3(.83,.95,1.),fresnel)+vec3(.007,.009,.011);
      #include <opaque_fragment>
    `,
      );
  };
  const stone = mat("#b4aea0", noise),
    dark = mat("#292b29"),
    silver = mat("#c5c0b9"),
    warm = mat("#9a836b", noise),
    deck = mat("#c59769", noise);

  warm.map = oak;
  warm.color.setRGB(4.4, 7.1, 9.3);
  warm.roughness = 0.59;

  silver.metalness = 0.45;
  const boxGeo = new T.BoxGeometry();
  function insert(
    parent: T.Object3D,
    geom: T.BufferGeometry,
    material: T.Material,
    p: V,
  ) {
    const m = new T.Mesh(geom, material);
    m.position.set(...p);
    m.castShadow = true;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  }
  function box(
    material: T.Material,
    size: V,
    pos: V,
    parent: T.Object3D = scene,
  ) {
    const m = insert(parent, boxGeo, material, pos);
    m.scale.set(...size);
    return m;
  }
  function group(x: number, z: number, angle = 0) {
    const g = new T.Group();
    g.rotation.y = angle * deg;
    g.position.set(x, 0, z);
    scene.add(g);
    return g;
  }
  const entry = frames.clone(),
    rainwater = trim.clone();
  let changeProfile: (value: string, lightBrick: boolean) => void;
  if (m) {
    changeProfile = buildModel(m, {
      entry,
      gutter: rainwater,
      box,
      group,
      insert,
      texture,
      plaster,
      frames,
      pane,
      trim,
      dark,
      stone,
      warm,
      silver,
      roof,
    });
  } else {
    // Wall sections are broken around openings for proper recessed reveals.
    const front = group(0, D),
      back = group(0, -D, 180),
      left = group(-W, 0, -90),
      right = group(W, 0, 90);
    function wall(
      g: T.Group,
      half: number,
      openings: [number, number, number, number, number][],
    ) {
      let start = -half;
      function section(x: number, w: number, b: number, t: number) {
        if (t > b) box(plaster, [w, t - b, 0.24], [x, (t + b) / 2, -0.12], g);
      }
      for (const [x, w, b, t, n] of openings) {
        section((start + x - w / 2) / 2, x - w / 2 - start, 0, eave);
        section(x, w, 0, b);
        section(x, w, t, eave);
        start = x + w / 2;
        const h = t - b,
          mid = (b + t) / 2;
        box(n ? frames : entry, [w, h, 0.09], [x, mid, -0.155], g);
        if (n === 0) {
          box(dark, [w - 0.085, h - 0.105, 0.018], [x, mid, -0.108], g);
          box(entry, [w - 0.115, h - 0.125, 0.028], [x, mid, -0.097], g);
          box(silver, [0.06, 0.16, 0.026], [x + 0.36, 1, -0.068], g);
          box(silver, [0.165, 0.027, 0.045], [x + 0.3, 1.052, -0.04], g);
          box(dark, [0.022, 0.031, 0.01], [x + 0.36, 0.96, -0.052], g);
          for (let i = 1; i < 6; i++)
            box(dark, [w - 0.115, 0.006, 0.003], [x, (i * h) / 6, -0.082], g);
        } else {
          box(dark, [w - 0.11, h - 0.11, 0.024], [x, mid, -0.106], g);
          box(pane, [w - 0.144, h - 0.144, 0.018], [x, mid, -0.088], g);
          if (n === 2)
            box(frames, [0.081, h, 0.061], [x + w * 0.15, mid, -0.077], g);
          box(
            frames,
            [w + 0.035, 0.033, 0.255],
            [x, b + 0.016, -0.042],
            g,
          ).rotation.x = 0.062;
          if (b > 0)
            box(frames, [w + 0.035, 0.046, 0.017], [x, b - 0.014, 0.084], g);
        }
      }
      section((start + half) / 2, half - start, 0, eave);
    }
    wall(front, W, [
      [-3.97, 0.98, 0.46, 2.2, 1],
      [0.5, 1.08, 0, 2.2, 0],
      [4.66, 2.16, 1.02, 2.2, 2],
    ]);
    wall(back, W, [
      [-1.16, 2.38, 0.46, 2.2, 1],
      [1.61, 0.98, 0.46, 2.2, 1],
    ]);
    wall(left, D, [[-2.55, 2.12, 0.46, 2.2, 2]]);
    wall(right, D, [[1.84, 3.04, 0, 2.2, 2]]);
    box(stone, [2 * W - 0.07, 0.165, 2 * D - 0.07], [0, -0.08, 0]);
    for (const g of [left, right]) {
      const tri = new T.Shape();
      tri.moveTo(-D, eave - 0.003);
      tri.lineTo(D, eave - 0.003);
      tri.lineTo(0, ridge);
      tri.closePath();
      insert(
        g,
        new T.ExtrudeGeometry(tri, { depth: 0.23, bevelEnabled: false }),
        plaster,
        [0, 0, -0.23],
      );
    }
    // A stamped modular roof. Every panel has a raised rib, overlapping lip and folded edges.
    const slope = (D + 0.32) / Math.cos(30 * deg);
    const columns = 44,
      rows = 15,
      pitch = (2 * W + 0.34) / columns,
      fall = slope / rows;
    const waves = [
      [0, 0.015, 0.5],
      [0.025, 0.018, 0.8],
      [0.08, 0.039, 0.92],
      [0.13, 0.043, 1.08],
      [0.19, 0.037, 0.98],
      [0.27, 0.011, 0.85],
      [0.35, 0.004, 0.93],
      [0.6, 0.002, 1],
      [0.84, 0.005, 1.03],
      [0.93, 0.009, 0.97],
      [1, 0.015, 0.78],
    ];
    const laps = [
      [0, 0, 0.62],
      [0.085, 0.002, 0.83],
      [0.27, 0.006, 0.98],
      [0.94, 0.022, 1.02],
      [1, 0.019, 0.88],
      [1, -0.002, 0.53],
    ];
    const pos: number[] = [],
      colors: number[] = [],
      indices: number[] = [];
    for (const [j, [v, dy, shade]] of laps.entries())
      for (const [i, [u, y, k]] of waves.entries()) {
        pos.push((u - 0.5) * pitch, y + dy, v * fall);
        colors.push(k * shade, k * shade, k * shade);
        if (i > 0 && j > 0) {
          const p = pos.length / 3 - 1,
            q = p - waves.length;
          indices.push(q - 1, p - 1, q, p - 1, p, q);
        }
      }
    const sheet = new T.BufferGeometry();
    sheet.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    sheet.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    sheet.setIndex(indices);
    sheet.computeVertexNormals();
    const strips = new T.InstancedMesh(sheet, roof, 2 * columns * rows);
    strips.receiveShadow = true;
    const matrix = new T.Matrix4(),
      offset = new T.Matrix4();
    let idx = 0;
    for (const side of [1, -1]) {
      const pitchMatrix = new T.Matrix4()
        .makeRotationY(side === 1 ? 0 : Math.PI)
        .multiply(new T.Matrix4().makeRotationX(Math.PI / 6));
      pitchMatrix.setPosition(0, ridge + 0.014, 0);
      for (let i = 0; i < columns; i++)
        for (let row = 0; row < rows; row++) {
          offset.makeTranslation(
            (i + 0.5 - columns * 0.5) * pitch,
            0,
            row * fall,
          );
          matrix.multiplyMatrices(pitchMatrix, offset);
          strips.setMatrixAt(idx, matrix);
          strips.setColorAt(
            idx++,
            new T.Color().setScalar(0.85 + rand() * 0.235),
          );
        }
      const p: V = [0, ridge - slope * 0.25 - 0.072, side * (D + 0.32) * 0.5];
      box(trim, [2 * W + 0.44, 0.134, slope], p).rotation.x = side * 30 * deg;
      for (const dir of [-1, 1]) {
        box(
          trim,
          [0.086, 0.241, slope + 0.074],
          [dir * (W + 0.21), p[1] - 0.001, p[2]],
        ).rotation.x = side * 30 * deg;
        box(
          trim,
          [0.102, 0.035, slope + 0.11],
          [dir * (W + 0.21), p[1] + 0.119, p[2] + side * 0.07],
        ).rotation.x = side * 30 * deg;
      }
      const x = -side * 5.87;
      const gutterY = ridge - slope / 2 - 0.078,
        gutterZ = side * (D + 0.38);
      const gutter = insert(
        scene,
        new T.CylinderGeometry(
          0.085,
          0.085,
          2 * W + 0.51,
          16,
          1,
          false,
          Math.PI,
          Math.PI,
        ),
        rainwater,
        [0, gutterY, gutterZ],
      );
      gutter.rotation.z = Math.PI / 2;
      for (const edge of [-1, 1])
        insert(
          scene,
          new T.CylinderGeometry(0.013, 0.013, 2 * W + 0.51, 8),
          rainwater,
          [0, gutterY, gutterZ + edge * 0.078],
        ).rotation.z = Math.PI / 2;
      const downspout = new T.CatmullRomCurve3([
        new T.Vector3(x, -0.1, side * (D + 0.085)),
        new T.Vector3(x, gutterY - 0.52, side * (D + 0.085)),
        new T.Vector3(x, gutterY - 0.38, side * (D + 0.085)),
        new T.Vector3(x, gutterY - 0.14, gutterZ),
        new T.Vector3(x, gutterY - 0.02, gutterZ),
      ]);
      insert(
        scene,
        new T.TubeGeometry(downspout, 32, 0.047, 12, false),
        rainwater,
        [0, 0, 0],
      );
      for (const y of [0.23, 1.04, 1.83]) {
        insert(
          scene,
          new T.CylinderGeometry(0.057, 0.057, 0.036, 12),
          rainwater,
          [x, y, side * (D + 0.085)],
        );
        box(rainwater, [0.036, 0.055, 0.086], [x, y, side * (D + 0.035)]);
      }
    }
    scene.add(strips);
    const caps = new T.InstancedMesh(
      new T.CylinderGeometry(0.097, 0.109, 0.349, 12),
      trim,
      38,
    );
    for (let i = 0; i < 38; i++) {
      matrix.makeRotationZ(Math.PI / 2);
      matrix.setPosition((i - 18.5) * 0.341, ridge + 0.052, 0);
      caps.setMatrixAt(i, matrix);
    }
    caps.receiveShadow = true;
    scene.add(caps);
    const standingSeams = group(0, 0);
    for (const sign of [-1, 1]) {
      for (let i = -13; i <= 13; i++)
        box(
          trim,
          [0.032, 0.065, slope],
          [i * 0.47, ridge - 0.25 * slope + 0.012, sign * (D + 0.32) * 0.5],
          standingSeams,
        ).rotation.x = sign * 30 * deg;
    }
    changeProfile = (value) => {
      strips.visible = caps.visible = value === "tile";
      standingSeams.visible = !strips.visible;
    };

    // Entrance light, address plaque, and matching sconces flanking the garden.
    const light = mat("#fff6de");
    for (const [g, x] of [
      [front, 1.42],
      [back, -5.43],
      [back, 5.43],
    ] as const) {
      box(frames, [0.135, 0.24, 0.085], [x, 1.99, 0.048], g);
      box(light, [0.128, 0.024, 0.075], [x, 1.86, 0.048], g);
    }
    const signTex = texture((c) => {
      c.fillStyle = "#252728";
      c.fillRect(0, 0, 512, 512);
      c.fillStyle = "#ebe6dd";
      c.font = "bold 300px sans-serif";
      c.fillText("87", 84, 363);
    });
    box(mat("#ffffff", signTex), [0.245, 0.245, 0.023], [-0.47, 1.47, 0.014]);
  }
  const ground = load("grass_ground.jpg");
  ground.wrapS = ground.wrapT = T.RepeatWrapping;
  ground.repeat.set(10, 10);
  ground.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const floor = mat("#ffffff", ground);
  floor.color.setRGB(0.73, 1.67, 0.67);
  // Fade into the photographed meadow outside the plot, before the edge of the ground mesh.
  floor.transparent = true;
  floor.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <opaque_fragment>",
      `
      vec3 lawnPos = cameraPosition - (vec4(vViewPosition,0.) * viewMatrix).xyz;
      vec2 boundary=abs(lawnPos.xz)/${plotScale.toFixed(4)};
      float distanceToFence=max(boundary.x,boundary.y);
      diffuseColor.a*=1.-smoothstep(14.,21.,distanceToFence);
      outgoingLight*=.92-.33*smoothstep(9.,14.,distanceToFence);

        vec2 p=lawnPos.xz;
        float tuft=texture2D(map,p*.73).g;
        float strip=.5+.5*sin(p.x*1.41+p.y*.58);
        outgoingLight*=(.73+.22*strip+.72*tuft);
        outgoingLight*=1.-.38*smoothstep(11.,13.4,distanceToFence);

      #include <opaque_fragment>
    `,
    );
  };
  floor.bumpMap = ground;
  floor.bumpScale = 0.05;
  const plane = insert(
    scene,
    new T.PlaneGeometry(75, 75),
    floor,
    [0, -0.15, 0],
  );
  plane.rotation.x = -Math.PI / 2;
  plane.renderOrder = -2;
  plane.castShadow = false;
  const aoTex = texture((c) => {
    const grad = c.createRadialGradient(256, 256, 1, 256, 256, 253);
    grad.addColorStop(0, "#302815aa");
    grad.addColorStop(0.55, "#30281550");
    grad.addColorStop(1, "#30281500");
    c.fillStyle = grad;
    c.fillRect(0, 0, 512, 512);
  });
  const floorAO = new T.MeshBasicMaterial({
    map: aoTex,
    transparent: true,
    depthWrite: false,
  });
  function shadow(x: number, z: number, w: number, d: number) {
    const shade = new T.Mesh(new T.PlaneGeometry(w, d), floorAO);
    shade.position.set(x, -0.145, z);
    shade.renderOrder = 1;
    shade.rotation.x = -Math.PI / 2;
    scene.add(shade);
    return shade;
  }
  shadow(0, 0, halfW * 3.1, halfD * 3.2);
  for (const sign of [-1, 1]) {
    shadow(0, sign * (halfD - 0.12), halfW * 2 + 1, 1.75);
    shadow(sign * (halfW - 0.11), 0, 1.9, halfD * 2 + 1);
  }
  for (let i = 0; halfD + 0.3 + i * 0.69 < 13.7 * plotScale; i++) {
    const z = halfD + 0.3 + i * 0.69;
    box(
      stone,
      [1.52, i === 0 ? 0.15 : 0.04, 0.61],
      [door, i === 0 ? -0.075 : -0.122, z],
    );
    shadow(door, z, 2.8, 1.3);
  }
  // A low timber boundary beyond the sight-line between the orbit and the plinth.
  const railMaterial = mat("#816b56", noise);
  const rails = new T.InstancedMesh(boxGeo, railMaterial, 540);
  let railCount = 0;
  const railObj = new T.Object3D();
  function fence(x: number, z: number, length: number, angle: number) {
    const count = Math.ceil(length / 2.5),
      spacing = length / count;
    for (let i = 0; i <= count; i++) {
      const start = i * spacing - length / 2;
      railObj.rotation.y = angle;
      railObj.position.set(
        x + start * Math.cos(angle),
        0.47,
        z - start * Math.sin(angle),
      );
      railObj.scale.set(0.095, 1.28, 0.095);
      railObj.updateMatrix();
      rails.setMatrixAt(railCount, railObj.matrix);
      rails.setColorAt(railCount++, new T.Color("#777777"));
      if (i === count) continue;
      for (let j = 0; j < 10; j++) {
        railObj.scale.set(spacing - 0.07, 0.095, 0.037);
        railObj.position.set(
          x + (start + spacing / 2) * Math.cos(angle),
          -0.036 + j * 0.117,
          z - (start + spacing / 2) * Math.sin(angle),
        );
        railObj.updateMatrix();
        rails.setMatrixAt(railCount, railObj.matrix);
        rails.setColorAt(
          railCount++,
          new T.Color().setScalar(0.67 + rand() * 0.28),
        );
      }
    }
  }
  fence(0, -13.6, 28, 0);
  const gate = door / plotScale;
  fence((gate - 0.8 - 14) / 2, 13.6, 13.2 + gate, 0);
  fence((gate + 0.8 + 14) / 2, 13.6, 13.2 - gate, 0);
  fence(14, 0, 27.2, Math.PI / 2);
  fence(-14, 0, 27.2, Math.PI / 2);
  rails.count = railCount;
  rails.castShadow = rails.receiveShadow = true;
  rails.scale.set(plotScale, 1, plotScale);
  scene.add(rails);
  const terrace = group(deckStart[0], deckStart[1], deckStart[2]);
  loungers(terrace, deck, oak, noise, floorAO);
  const deckShadow = shadow(
    deckStart[0] + (gardenBehind ? 0 : 2.31),
    deckStart[1] - (gardenBehind ? 2.31 : 0),
    gardenBehind ? 9 : 8,
    gardenBehind ? 8 : 9,
  );
  landscape(scene, terrace, rand, shadow, noise, {
    halfW,
    halfD,
    door,
    plotScale,
    slug,
  });
  // Shadows of a tree just outside the plot break up the grass and plaster.
  const canopy = texture((c) => {
    c.fillStyle = "#fff";
    for (let i = 0; i < 76; i++) {
      const theta = rand() * Math.PI * 2,
        radius = Math.sqrt(rand()) * 185;
      const x = 256 + Math.cos(theta) * radius,
        y = 256 + Math.sin(theta) * radius;
      for (let j = 0; j < 78; j++) {
        const a = rand() * Math.PI * 2,
          r = rand() * 66;
        c.beginPath();
        c.ellipse(
          x + Math.sin(a) * r,
          y + Math.cos(a) * r,
          3 + rand() * 5,
          2 + rand() * 2,
          a,
          0,
          Math.PI * 2,
        );
        c.fill();
      }
    }
  });
  const shadeMat = new T.MeshBasicMaterial({
    map: canopy,
    side: T.DoubleSide,
    alphaTest: 0.5,
    colorWrite: false,
    depthWrite: false,
  });
  for (const [x, y, z, scale] of [
    [17, 8, 1, 8],
    [12, 7, 11, 9],
    [4, 9, 10, 10],
    [23, 8, 8, 9],
    [13, 8, -6, 11],
    [9, 8, 16, 11],
    [0, 9, -2, 10],
  ]) {
    const shade = insert(scene, new T.PlaneGeometry(scale, scale), shadeMat, [
      x,
      y,
      gardenBehind ? -z : z,
    ]);
    shade.rotation.x = Math.PI / 2;
  }
  let aspect = 0;
  function render(angle: number, zoom: number, elevation = 0) {
    const r = angle * deg;

    const terraceView = Math.pow(
      Math.max(0, gardenBehind ? -Math.cos(r) : Math.sin(r)),
      4,
    );
    camera.zoom =
      zoom * (1 - (m && m.style !== "gable" ? 0.09 : 0.115) * terraceView);
    camera.updateProjectionMatrix();
    camera.position.set(
      distance * Math.sin(r),
      3.15 + distance * elevation,
      distance * Math.cos(r),
    );
    camera.lookAt(
      (gardenBehind ? deckStart[0] * 0.37 : Math.min(3.75, halfW * 0.46)) *
        terraceView,
      target - (m ? 0.09 : 0.25) * terraceView,
      (gardenBehind ? -Math.min(2.1, halfD * 0.36) : deckStart[1] * 0.32) *
        terraceView,
    );
    horizon.position.copy(camera.position);
    horizon.position.y -= 6.2;
    drawScene();
  }
  function resize() {
    const w = Math.max(canvas.clientWidth, 1),
      h = Math.max(canvas.clientHeight, 1);
    const dpr = Math.min(
      Math.max(1.15, window.devicePixelRatio),
      Math.sqrt(2350000 / (w * h)),
    );
    renderer.setPixelRatio(Math.min(Math.max(1, dpr), 1.8));
    renderer.setSize(w, h, false);
    aspect = w / h;
    camera.aspect = aspect;
    const mobile = window.innerWidth <= 850;
    const minVertical = mobile ? (h < 295 ? 8.6 : 7.5) : 6.15;
    // Reserve room above and below tall houses for the model picker and orbit controls.
    const framing = mobile
      ? h < 295
        ? 1.52
        : 1.39
      : h < 620 || aspect < 1.1
        ? 1.19
        : 1.04;
    camera.fov =
      (2 *
        Math.atan(
          Math.max(
            (m ? radius * 1.37 : 10.5) / aspect,
            minVertical,
            m ? m.top * framing * (m.style === "flat" ? 1.14 : 1) : 0,
          ) / distance,
        )) /
      deg;
    camera.updateProjectionMatrix();
  }
  function paint(f: Finish) {
    const lightBrick = slug === "prenovi-113" && f.cladding === "silverBrick";
    entranceFinish.value = lightBrick
      ? 3
      : f.cladding === "wood"
        ? 1
        : f.cladding === "brick"
          ? 2
          : 0;
    plaster.color.set(f.plaster);
    frames.color.set(f.frames);
    entry.color.set(f.entry);
    rainwater.color.set(f.gutter);
    changeProfile(f.profile, lightBrick);
    roof.color.set(f.roof);
    trim.color.set(f.roof).multiplyScalar(f.profile === "seam" ? 0.78 : 0.58);
    terrace.visible = f.deck !== "none";
    deckShadow.visible = terrace.visible;
    if (terrace.visible) deck.color.set(f.deck);
    renderer.shadowMap.needsUpdate = true;
  }
  return {
    resize,
    paint,
    render,
    dispose() {
      disposed = true;
      cancelAnimationFrame(frame);
      scene.traverse((o) => {
        if (o instanceof T.Mesh) {
          o.geometry.dispose();
          o.material.dispose();
          if (o instanceof T.InstancedMesh) o.dispose();
        }
      });
      textures.forEach((t) => t.dispose());
      sun.shadow.dispose();
      lighting?.dispose();
      renderer.dispose();
    },
  };
}
