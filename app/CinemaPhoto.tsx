"use client";

import { useId } from "react";
import { silverBrick, type Elevation, type View } from "./elevations";
import type { Choice } from "./HousePreview";
import styles from "./HousePreview.module.css";

function asset(slug: string, view: View, variant: number) {
  const folder = slug === "master-160k" ? "k" : slug.replace("prenovi-", "");
  return (
    "/cinema/" +
    folder +
    "/" +
    view +
    "-" +
    (variant === silverBrick ? "stone" : variant) +
    ".webp"
  );
}

export function preloadCinema(slug: string, side: boolean) {
  const views: View[] = side
    ? ["front", "garden", "side"]
    : ["front", "garden"];
  if (slug === "prenovi-113") {
    const front = new Image();
    front.fetchPriority = "low";
    front.src = asset(slug, "front", silverBrick);
  }
  for (const view of views) {
    for (const index of [1, 2]) {
      const file = new Image();
      file.fetchPriority = "low";
      file.src = asset(slug, view, index);
    }
  }
}

// Use only the reference pixels belonging to each finish. This keeps the
// landscaping and light registered when two finishes come from different renders.
export function CinemaPhoto({
  slug,
  name,
  shot,
  path,
  active,
  choice,
  full,
  cover: fillFrame = false,
  onError,
}: {
  slug: string;
  name: string;
  shot: View;
  path: Elevation;
  active: boolean;
  choice: Choice;
  full: boolean;
  cover?: boolean;
  onError: () => void;
}) {
  const uid = useId().replace(/[^a-z0-9]/gi, "");
  const { roof, profile, plaster, cladding, entry, frames, gutter, deck } =
    choice;
  const brick = slug === "prenovi-113" && cladding === silverBrick;
  const brickFront = brick && shot === "front";
  const base = brickFront || shot === "angle" ? silverBrick : 0;
  const y = (path.center ?? 225) - path.height / 2;
  const [cy, w, h] = path.frame;
  const box = full ? [0, y, 800, path.height] : [400 - w / 2, cy - h / 2, w, h];
  const url = (id: string) => "url(#" + uid + id + ")";
  function image(i: number) {
    return (
      <image
        href={asset(slug, shot, i)}
        x={0}
        y={y}
        width={800}
        height={path.height}
        preserveAspectRatio="none"
        onError={onError}
      />
    );
  }
  function layer(key: string, d: string, i: number, filter?: string) {
    return (
      <g>
        <defs>
          <clipPath id={uid + key}>
            <path d={d} clipRule="evenodd" />
          </clipPath>
        </defs>
        <g clipPath={url(key)}>
          <g filter={filter ? url(filter) : undefined}>{image(i)}</g>
        </g>
      </g>
    );
  }
  function tone(
    key: string,
    red: number,
    green: number,
    blue: number,
    offset = 0,
  ) {
    return (
      <filter
        id={uid + key}
        colorInterpolationFilters="sRGB"
        x="0%"
        y="0%"
        width="100%"
        height="100%"
      >
        <feColorMatrix type="saturate" values="0" />
        <feComponentTransfer>
          <feFuncR type="linear" slope={red} intercept={offset} />
          <feFuncG type="linear" slope={green} intercept={offset} />
          <feFuncB type="linear" slope={blue} intercept={offset} />
        </feComponentTransfer>
      </filter>
    );
  }
  const panels = brick ? 0 : path.originalWood ? [2, 0, 1][cladding] : cladding;
  const terrace = path.stone ? deck : [1, 2, 0][deck];
  const cover = path.trim
    ? 0
    : profile !== path.profile
      ? 1
      : roof === 2
        ? 2
        : 0;
  const roofTone =
    roof === cover ? undefined : ["graphite", "clay", "brown"][roof];
  const windows = path.windows
    .map(([x, t, r, b]) => `M${x} ${t}H${r}V${b}H${x}Z`)
    .join(" ");
  const panelTone = path.originalWood
    ? ["ivory", "sand", undefined][plaster]
    : [undefined, "warm", "grey"][plaster];
  return (
    <div
      className={styles.elevation}
      data-tall={path.frame[2] >= 530}
      data-shot={shot}
      data-active={active}
      aria-hidden={!active}
    >
      {!full && (
        <div
          className={styles.backdrop}
          style={{ backgroundImage: "url(" + asset(slug, shot, base) + ")" }}
        />
      )}
      <svg
        className={styles.rendering}
        role={active ? "img" : undefined}
        aria-label={
          name +
          " " +
          {
            front: "od frontu",
            garden: "od ogrodu",
            side: "z boku",
            angle: "od frontu pod kątem",
          }[shot] +
          " w wybranym wykończeniu"
        }
        data-shot={shot}
        viewBox={box.join(" ")}
        preserveAspectRatio={fillFrame ? "xMidYMid slice" : "xMidYMid meet"}
      >
        <defs>
          {tone("graphite", 0.81, 0.85, 0.9)}
          {tone("clay", 1.7, 0.65, 0.42, 0.045)}
          {tone("brown", 1.01, 0.63, 0.43, 0.01)}
          {tone("silver", 1.21, 1.25, 1.28, 0.33)}
          {tone("paving", 0.92, 0.91, 0.89, 0.075)}
          {tone("ivory", 1.08, 1.06, 1.02, 0.16)}
          {tone("sand", 1.1, 0.89, 0.66, 0.08)}
          {tone("warm", 1.11, 0.85, 0.59)}
          {tone("grey", 0.69, 0.64, 0.61)}
          <linearGradient id={uid + "fadeY"} x1="0" x2="0" y1="0" y2="1">
            <stop stopColor="white" stopOpacity="0" />
            <stop offset="12%" stopColor="white" />
            <stop offset="90%" stopColor="white" />
            <stop offset="100%" stopColor="white" stopOpacity="0" />
          </linearGradient>
          <linearGradient id={uid + "fadeX"}>
            <stop stopColor="white" stopOpacity="0" />
            <stop offset="5%" stopColor="white" />
            <stop offset="95%" stopColor="white" />
            <stop offset="100%" stopColor="white" stopOpacity="0" />
          </linearGradient>
          {["X", "Y"].map((axis) => (
            <mask
              key={axis}
              id={uid + axis}
              maskUnits="userSpaceOnUse"
              x="0"
              y={y}
              width="800"
              height={path.height}
            >
              <rect
                y={y}
                width="800"
                height={path.height}
                fill={url("fade" + axis)}
              />
            </mask>
          ))}
          <mask
            id={uid + "wall"}
            maskUnits="userSpaceOnUse"
            x="0"
            y={y}
            width="800"
            height={path.height}
          >
            <path d={path.wall} fill="white" />
            {path.windows.map(([x, t, r, b]) => (
              <rect
                key={x + "-" + t}
                x={x - 1}
                y={t - 1}
                width={r - x + 2}
                height={b - t + 2}
                fill="black"
              />
            ))}
            {[path.door, path.panels, path.gutter].map(
              (d, i) => d && <path key={i} d={d} fill="black" />,
            )}
          </mask>
        </defs>
        <g mask={full ? undefined : url("X")}>
          <g mask={full ? undefined : url("Y")}>{image(base)}</g>
        </g>
        {plaster !== 0 &&
          (brickFront ? (
            layer(
              "band",
              "M221 166L382 21L543 166V283H510V162L382 45L253 162V398H221Z M298 283H547V389H532V306H298Z",
              base,
              plaster === 1 ? "warm" : "grey",
            )
          ) : (
            <g mask={url("wall")}>{image(plaster)}</g>
          ))}
        {path.panels &&
          (panels !== 0 || (cladding === 0 && plaster !== 0)) &&
          layer(
            "panels",
            path.panels,
            panels,
            cladding === 0 ? panelTone : undefined,
          )}
        {frames !== (brickFront ? 1 : 0) &&
          windows &&
          layer("frames", windows, frames)}
        {path.door &&
          entry !== (brickFront ? 1 : 0) &&
          layer("entry", path.door, entry)}
        {path.deck &&
          (terrace !== 0 || path.paving) &&
          layer(
            "deck",
            path.deck,
            terrace,
            path.paving && deck === 2 ? "paving" : undefined,
          )}
        {(cover !== 0 || roofTone) &&
          layer("cover", path.roof, cover, roofTone)}
        {gutter !== 0 &&
          layer("gutter", path.gutter, 0, gutter === 1 ? "silver" : "brown")}
      </svg>
    </div>
  );
}
