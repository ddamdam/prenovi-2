"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import type { Choice } from "./HousePreview";
import styles from "./HousePreview.module.css";

type View = "front" | "garden" | "wide";
type Frame = {
  view: View;
  file: string;
  cladding: number;
  profile: number;
  deck: number;
};
function frame(view: View, choice: Choice): Frame {
  const { cladding, profile, deck } = choice;
  const name =
    view === "front" ? "front-" + cladding + "-" + profile : view + "-" + deck;
  return {
    view,
    cladding,
    profile,
    deck,
    file: "/cinema/87/studio/" + name + ".webp",
  };
}

// All coordinates are in the native full photograph. A material change never
// splices together parts of two renders. Tint only the current frame.
function rect(l: number, t: number, r: number, b: number) {
  return `M${l} ${t}H${r}V${b}H${l}Z`;
}
function surfaces({ view, cladding, profile, deck }: Frame) {
  if (view === "front") {
    const windows = rect(249, 641, 337, 831) + rect(886, 641, 1093, 765);
    const glass =
      rect(261, 652, 329, 821) +
      rect(895, 652, 1004, 757) +
      rect(1016, 652, 1080, 757);
    const entrance =
      cladding === 2 ? [521, 769] : profile ? [544, 743] : [551, 741];
    const opening =
      cladding === 0
        ? rect(601, 640, 699, 836)
        : rect(entrance[0], 624, entrance[1], 842);
    return {
      wall:
        "M112 624H1144V841H753L744 835H550L541 841H112Z" + windows + opening,
      roof: "M89 605L169 454H1080L1163 605Z",
      gutter: "M89 605H1163V613H132V627L142 647V852H133V648L126 628V613H89Z",
      frames: windows + glass,
      entry:
        rect(605, 646, 694, 832) +
        "M671 732H682V730H687V737H682V735H671Z M682 740H687V747H682Z",
    };
  }
  if (view === "wide") {
    const opening = rect(786, 523, 1037, 724);
    return {
      wall:
        (deck === 2
          ? "M430 515L768 299L1102 515V732H430Z"
          : "M430 515L768 299L1102 515V725H657L649 732H430Z") + opening,
      roof: "M414 490L768 260L1119 490V511H1101L768 296L430 511H414Z",
      gutter:
        "M413 510H420V521L430 527V727H424V532L413 524Z M1110 511H1119V525L1110 533V727H1103V530L1110 522Z",
      frames: opening + rect(793, 533, 888, 716) + rect(898, 533, 1025, 716),
    };
  }
  const opening = rect(648, 639, 975, 897);
  return {
    wall:
      (deck === 2
        ? "M186 626L626 355L1061 626V908H186Z"
        : "M186 626L626 355L1061 626V897H482L471 908H186Z") + opening,
    roof: "M166 595L626 307L1085 595V626H1061L626 351L185 626H166Z",
    gutter:
      "M163 622H170V636L186 645V901H181V653L163 641Z M1078 625H1087V638L1072 651V901H1062V648L1078 634Z",
    frames: opening + rect(658, 652, 780, 887) + rect(794, 652, 959, 887),
  };
}

type Tone = [number, number, number, number?, number?, number?];
const colours: Record<string, [Tone, Tone]> = {
  wall: [
    [1.01, 0.89, 0.73],
    [0.63, 0.67, 0.73],
  ],
  roof: [
    [1.54, 0.66, 0.45, 0.085, 0.01, 0],
    [0.97, 0.64, 0.48, 0.025, 0.01, 0],
  ],
  gutter: [
    [1.15, 1.14, 1.13, 0.37, 0.38, 0.4],
    [1.18, 0.79, 0.53, 0.12, 0.04, 0.01],
  ],
  joinery: [
    [1.25, 1.03, 0.72, 0.23, 0.112, 0.045],
    [1.22, 1.19, 1.13, 0.58, 0.57, 0.53],
  ],
};

export default function Studio87({
  choice,
  garden,
  full,
  entrance,
}: {
  choice: Choice;
  garden: boolean;
  full: boolean;
  entrance: boolean;
}) {
  const host = useRef<HTMLDivElement>(null);
  const [wide, setWide] = useState(false);
  const [failed, setFailed] = useState("");
  const desired = frame(garden ? (wide ? "wide" : "garden") : "front", choice);
  const [displayed, display] = useState(desired);
  useLayoutEffect(() => {
    const el = host.current!;
    const update = () =>
      setWide(
        el.clientWidth >
          el.clientHeight * (el.clientHeight < 420 ? 1.15 : 1.35),
      );
    update();
    const resize = new ResizeObserver(update);
    resize.observe(el);
    return () => resize.disconnect();
  }, []);
  // Wait until the requested file has decoded before replacing the whole photo.
  // Rapid switching must never allow an older request to win.
  useEffect(() => {
    if (displayed.file === desired.file) return;
    let cancelled = false;
    const photo = new Image();
    photo.src = desired.file;
    photo
      .decode()
      .then(() => {
        if (!cancelled) {
          display(desired);
          setFailed("");
        }
      })
      .catch(() => {
        if (!cancelled) setFailed(desired.file);
      });
    return () => {
      cancelled = true;
    };
  }, [desired.file, displayed.file]);

  return (
    <div
      ref={host}
      className={styles.studio}
      data-view={displayed.view}
      data-full={full}
      data-entrance={entrance}
      aria-busy={displayed.file !== desired.file && failed !== desired.file}
    >
      <StudioFrame
        choice={choice}
        displayed={displayed}
        onError={() => setFailed(displayed.file)}
      />
      {failed === desired.file && (
        <p role="alert">Nie udało się wczytać wizualizacji.</p>
      )}
    </div>
  );
}

export function StarterSample({
  choice,
  group,
  index,
}: {
  choice: Choice;
  group: "profile" | "roof" | "cladding";
  index: number;
}) {
  const options = { ...choice, [group]: index };
  const crop =
    group === "cladding"
      ? "476 606 348 248"
      : group === "profile"
        ? "461 457 376 140"
        : "501 462 218 136";
  return (
    <StudioFrame
      choice={options}
      displayed={frame("front", options)}
      crop={crop}
      sample={group}
    />
  );
}

function StudioFrame({
  displayed,
  choice,
  crop,
  sample,
  onError,
}: {
  displayed: Frame;
  choice: Choice;
  crop?: string;
  sample?: string;
  onError?: () => void;
}) {
  const uid = useId().replace(/[^a-z0-9]/gi, "");
  const { view } = displayed;
  const shape = surfaces(displayed);
  const width = view === "wide" ? 1536 : 1254;
  const height = view === "wide" ? 1024 : 1254;
  function tint(part: string, path: string, option: number, palette = part) {
    if (
      !option ||
      (sample &&
        (sample === "cladding"
          ? part !== "wall" && part !== "entry"
          : part !== "roof"))
    )
      return null;
    const key = uid + part;
    const [r, g, b, x = 0, y = 0, z = 0] = colours[palette][option - 1];
    return (
      <g>
        <defs>
          <clipPath id={key}>
            <path d={path} clipRule="evenodd" />
          </clipPath>
          <filter
            id={key + "Tone"}
            colorInterpolationFilters="sRGB"
            filterUnits="userSpaceOnUse"
            x={part === "entry" ? 600 : 0}
            y={part === "entry" ? 640 : 0}
            width={part === "entry" ? 100 : width}
            height={part === "entry" ? 200 : height}
          >
            {part !== "wall" && <feColorMatrix type="saturate" values="0.22" />}
            <feComponentTransfer result="tinted">
              <feFuncR type="linear" slope={r} intercept={x} />
              <feFuncG type="linear" slope={g} intercept={y} />
              <feFuncB type="linear" slope={b} intercept={z} />
            </feComponentTransfer>
            {part === "entry" && option === 1 && (
              <>
                <feTurbulence
                  baseFrequency=".48 .012"
                  numOctaves="3"
                  type="fractalNoise"
                  seed="87"
                  result="grain"
                />
                <feColorMatrix in="grain" type="saturate" values="0" />
                <feComponentTransfer>
                  <feFuncA type="linear" slope=".28" />
                </feComponentTransfer>
                <feBlend in2="tinted" mode="overlay" />
              </>
            )}
          </filter>
        </defs>
        <g clipPath={"url(#" + key + ")"}>
          <use href={"#" + uid + "photo"} filter={"url(#" + key + "Tone)"} />
        </g>
      </g>
    );
  }
  return (
    <svg
      role={sample ? undefined : "img"}
      aria-hidden={sample ? true : undefined}
      data-material={sample}
      aria-label={
        sample
          ? undefined
          : "STARTER 87 " +
            (view === "front" ? "od frontu" : "od ogrodu") +
            " w wybranym wykończeniu"
      }
      data-shot={sample ? undefined : view === "front" ? "front" : "garden"}
      viewBox={crop ?? `0 0 ${width} ${height}`}
      preserveAspectRatio="xMidYMid slice"
    >
      <defs>
        <image
          id={uid + "photo"}
          width={width}
          height={height}
          href={displayed.file}
          onError={onError}
        />
      </defs>
      <use href={"#" + uid + "photo"} />
      {tint("wall", shape.wall, choice.plaster)}
      {tint("roof", shape.roof, choice.roof)}
      {tint("gutter", shape.gutter, choice.gutter)}
      {tint("frames", shape.frames, choice.frames, "joinery")}
      {shape.entry && tint("entry", shape.entry, choice.entry, "joinery")}
    </svg>
  );
}
