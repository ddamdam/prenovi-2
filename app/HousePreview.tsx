"use client";

import { useId, useLayoutEffect, useRef, useState } from "react";
import { Expand, X, ZoomIn, ZoomOut } from "lucide-react";
import styles from "./HousePreview.module.css";
import { CinemaPhoto } from "./CinemaPhoto";
import Studio87 from "./Studio87";
import { elevations, type View } from "./elevations";
import type { House } from "./data";

export type Choice = Record<
  | "profile"
  | "roof"
  | "frames"
  | "entry"
  | "plaster"
  | "cladding"
  | "gutter"
  | "deck",
  number
>;
type Shot = "front" | "garden";
const asset = (shot: Shot, index: number) =>
  "/master-120/film/" + shot + "-" + index + ".webp";

export function preloadMaster120() {
  for (const shot of ["front", "garden"] as const) {
    for (const index of [0, 1, 2]) {
      const file = new Image();
      file.fetchPriority = "low";
      file.src = asset(shot, index);
    }
  }
}

// All masks are in source pixels (1672 × 941). Keep landscaping and the sky
// fixed to shot 0, even when every finish comes from a different reference.
const masks = {
  front: {
    tiles: "M255 458L377 305H1291L1411 458Z",
    seam: "M255 454L384 305H1285L1410 454Z",
    skylight: "M483 406L508 361H565L548 406Z",
    gutter: "M255 454H1409V465H255Z M268 464H279V652H268Z",
    stucco:
      "M260 466H1406V663H1090L1094 595L1067 547L1045 599L1042 663H1027V497H822V663H803L808 612L781 546L753 620L757 663H683V497H325V643L260 651Z M1188 497V604H1342V497Z",
    cladding:
      "M511 497H641V633L610 629L570 635L544 649H511Z M864 497H929V665H864Z",
    windows:
      "M325 497H511V634L488 630L456 644H325Z M641 497H681V640L641 632Z M822 497H864V665H822Z M1187 497H1339V603H1187Z",
    door: "M929 497H1027V665H929Z",
  },
  garden: {
    tiles: "M255 454L380 298H1289L1414 454Z",
    seam: "M258 450L387 299H1282L1410 450Z",
    skylight: "",
    gutter: "M258 450H1412V461H258Z M271 460H282V665H271Z",
    stucco:
      "M262 464H1407V661H1298V494H800V642L745 621L732 661H680V625H563V494H397V625H344V661H262Z",
    cladding: "M876 494H995V662H876Z M1070 494H1174V662H1070Z",
    windows:
      "M397 494H563V621L531 614L546 580L509 566L484 592L502 617L397 626Z M800 494H876V662H818L800 639Z M995 494H1070V662H995Z M1174 494H1298V662H1174Z",
    deck: "M813 674H1400L1454 697V712H795L798 695L808 697Z",
  },
};

type RGB = [number, number, number];
type Tone = { gain: RGB; offset?: RGB; neutral?: boolean };
const tones: Record<string, Tone> = {
  sand: { gain: [1, 0.91, 0.77] },
  grey: { gain: [0.73, 0.78, 0.83] },
  whitePanel: { gain: [1.08, 1.1, 1.1] },
  sandPanel: { gain: [1.08, 0.99, 0.85] },
  greyPanel: { gain: [0.81, 0.85, 0.9] },
  silver: { gain: [1.5, 1.55, 1.6], offset: [0.24, 0.25, 0.26], neutral: true },
  brown: {
    gain: [1.12, 0.8, 0.58],
    offset: [0.12, 0.069, 0.04],
    neutral: true,
  },
  slateTile: { gain: [0.83, 0.88, 0.93], neutral: true },
  brownTile: { gain: [0.89, 0.59, 0.47], neutral: true },
  redMetal: {
    gain: [1.23, 0.8, 0.61],
    offset: [0.19, 0.04, 0.01],
    neutral: true,
  },
};
function useLayers(shot: Shot, onError?: () => void) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const source = (i: number) => (
    <image width="1672" height="941" href={asset(shot, i)} onError={onError} />
  );
  function layer(name: string, mask: string, i: number, tone?: string) {
    const id = uid + name;
    const tint = tone && tones[tone];
    const [r, g, b] = tint ? (tint.offset ?? [0, 0, 0]) : [0, 0, 0];
    return (
      <g>
        <defs>
          <clipPath id={id}>
            <path d={mask} clipRule="evenodd" />
          </clipPath>
          {tint && (
            <filter
              id={id + "Tone"}
              colorInterpolationFilters="sRGB"
              x="0%"
              y="0%"
              width="100%"
              height="100%"
            >
              {tint.neutral && <feColorMatrix type="saturate" values="0" />}
              <feComponentTransfer>
                <feFuncR type="linear" slope={tint.gain[0]} intercept={r} />
                <feFuncG type="linear" slope={tint.gain[1]} intercept={g} />
                <feFuncB type="linear" slope={tint.gain[2]} intercept={b} />
              </feComponentTransfer>
            </filter>
          )}
        </defs>
        <g clipPath={"url(#" + id + ")"}>
          <g filter={tint ? "url(#" + id + "Tone)" : undefined}>{source(i)}</g>
        </g>
      </g>
    );
  }

  function roofLayer(profile: number, roof: number) {
    const path = masks[shot];
    return profile === 0
      ? layer(
          "tiles",
          path.tiles + path.skylight,
          1,
          ["slateTile", "", "brownTile"][roof],
        )
      : layer(
          "seam",
          path.seam + path.skylight,
          roof === 2 ? 2 : 0,
          roof === 1 ? "redMetal" : undefined,
        );
  }
  function claddingLayer(cladding: number, plaster: number) {
    return layer(
      "panels",
      masks[shot].cladding,
      [2, 0, 1][cladding],
      cladding === 0
        ? ["whitePanel", "sandPanel", "greyPanel"][plaster]
        : undefined,
    );
  }
  return { source, layer, roofLayer, claddingLayer };
}

// Sample the same finish and lighting as the facade, including the other
// current selection (e.g. a change of colour also updates both profiles).
export function FinishSample({
  choice,
  group,
  index,
}: {
  choice: Choice;
  group: "roof" | "profile" | "cladding";
  index: number;
}) {
  const { roofLayer, claddingLayer } = useLayers("front");
  const wall = group === "cladding";
  return (
    <svg
      aria-hidden="true"
      data-material=""
      viewBox={
        wall
          ? "517 510 118 105"
          : group === "profile"
            ? "738 323 362 110"
            : "742 323 214 110"
      }
      preserveAspectRatio="xMidYMid slice"
    >
      {wall
        ? claddingLayer(index, choice.plaster)
        : roofLayer(
            group === "profile" ? index : choice.profile,
            group === "roof" ? index : choice.roof,
          )}
    </svg>
  );
}

function Photograph({
  shot,
  choice,
  full,
  active,
  onError,
}: {
  shot: Shot;
  choice: Choice;
  full: boolean;
  active: boolean;
  onError: () => void;
}) {
  const { source, layer, roofLayer, claddingLayer } = useLayers(shot, onError);
  const path = masks[shot];
  const { profile, roof, gutter, cladding, frames, entry, plaster, deck } =
    choice;
  return (
    <div className={styles.picture} data-shot={shot}>
      {!full && (
        <>
          <div
            className={styles.sky}
            style={{ backgroundImage: "url(" + asset(shot, 0) + ")" }}
          />
          <div
            className={styles.lawn}
            style={{ backgroundImage: "url(" + asset(shot, 0) + ")" }}
          />
        </>
      )}
      <svg
        viewBox="0 0 1672 941"
        preserveAspectRatio={full ? "xMidYMid meet" : "xMidYMid slice"}
        role={active ? "img" : undefined}
        aria-hidden={!active}
        data-shot={shot}
        aria-label={
          "MASTER 120 " +
          (shot === "front" ? "od frontu" : "od ogrodu") +
          " w wybranym wykończeniu"
        }
      >
        {source(0)}
        {plaster !== 0 &&
          layer("stucco", path.stucco, 0, ["", "sand", "grey"][plaster])}
        {cladding !== 1 && claddingLayer(cladding, plaster)}
        {frames !== 0 && layer("windows", path.windows, frames)}
        {"door" in path && entry !== 0 && layer("door", path.door, entry)}
        {"deck" in path && deck !== 0 && layer("deck", path.deck, deck)}
        {gutter !== 0 &&
          layer("gutter", path.gutter, 0, gutter === 1 ? "silver" : "brown")}
        {(profile === 0 || roof !== 0) && roofLayer(profile, roof)}
      </svg>
    </div>
  );
}

// Keep the two elevations registered. Only fade the upper image so that
// the background never shows through, even on a quick change of direction.
export function Scene({
  onlyActive = false,
  cover = false,
  house,
  hasAngle,
  shot,
  choice,
  full,
  entrance,
}: {
  house: House;
  onlyActive?: boolean;
  cover?: boolean;
  hasAngle: boolean;
  shot: View;
  choice: Choice;
  full: boolean;
  entrance: boolean;
}) {
  const [unavailable, markUnavailable] = useState<
    Partial<Record<View, boolean>>
  >({});
  const views = elevations[house.slug];
  if (house.slug === "prenovi-87") {
    return (
      <div
        className={styles.camera}
        data-catalog="true"
        data-entrance={entrance}
        data-shot={shot}
      >
        <Studio87
          choice={choice}
          garden={shot === "garden"}
          full={full}
          entrance={entrance}
        />
      </div>
    );
  }
  const fail = (side: View) =>
    markUnavailable((prev) => ({ ...prev, [side]: true }));
  return (
    <div
      className={styles.camera}
      data-catalog={!!views}
      data-entrance={entrance}
      data-shot={shot}
    >
      {unavailable[shot] && (
        <p role="alert">Nie udało się wczytać wizualizacji.</p>
      )}
      <div hidden={unavailable[shot]}>
        {views
          ? (Object.keys(views) as View[])
              .filter((side) =>
                onlyActive ? side === shot : side !== "angle" || hasAngle,
              )
              .map((side) => (
                <CinemaPhoto
                  key={side}
                  cover={cover}
                  slug={house.slug}
                  name={house.name}
                  shot={side}
                  path={views[side]!}
                  choice={choice}
                  full={full}
                  active={shot === side}
                  onError={() => fail(side)}
                />
              ))
          : (["front", "garden"] as const)
              .filter((side) => !onlyActive || side === shot)
              .map((side) => (
                <Photograph
                  key={side}
                  shot={side}
                  choice={choice}
                  full={full && !cover}
                  active={shot === side}
                  onError={() => fail(side)}
                />
              ))}
      </div>
    </div>
  );
}

export default function HousePreview({
  house,
  hasAngle,
  choice,
  shot,
  setShot,
  entrance,
}: {
  house: House;
  hasAngle: boolean;
  choice: Choice;
  shot: View;
  setShot: (shot: View) => void;
  entrance: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const hasSide = !!elevations[house.slug]?.side;
  const views: View[] = [
    "front",
    ...(hasAngle ? ["angle" as const] : []),
    ...(hasSide ? ["side" as const] : []),
    "garden",
  ];
  const [expanded, expand] = useState(false);
  const [zoom, setZoom] = useState(false);
  const pan = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = pan.current;
    if (!expanded || !el) return;
    if (zoom)
      el.scrollTo(
        (el.scrollWidth - el.clientWidth) / 2,
        (el.scrollHeight - el.clientHeight) / 2,
      );
  }, [expanded, zoom]);
  function view(full: boolean) {
    return (
      <div
        className={styles.view}
        data-fill={!full && house.slug === "master-120"}
      >
        <div
          className={styles.photo}
          ref={full ? pan : undefined}
          data-zoom={full && zoom}
          tabIndex={full && zoom ? 0 : undefined}
        >
          <Scene
            house={house}
            hasAngle={hasAngle}
            shot={shot}
            choice={choice}
            full={full}
            entrance={entrance && !full}
          />
        </div>
        {full && (
          <div className={styles.top}>
            <span>{house.name}</span>
            <button
              aria-label={zoom ? "Pokaż cały kadr" : "Przybliż dom"}
              onClick={() => setZoom(!zoom)}
            >
              {zoom ? <ZoomOut size={19} /> : <ZoomIn size={19} />}
            </button>
            <button
              aria-label="Zamknij wizualizację"
              onClick={() => dialog.current?.close()}
            >
              <X size={20} />
            </button>
          </div>
        )}
        <div className={styles.bottom}>
          <div
            className={styles.switch}
            data-shot={shot}
            data-side={hasSide}
            data-angle={hasAngle}
            role="group"
            aria-label="Ujęcie domu"
          >
            <button
              aria-pressed={shot === "front"}
              onClick={() => setShot("front")}
            >
              Front
            </button>
            {hasAngle && (
              <button
                aria-pressed={shot === "angle"}
                onClick={() => setShot("angle")}
              >
                Skos
              </button>
            )}
            {hasSide && (
              <button
                aria-pressed={shot === "side"}
                onClick={() => setShot("side")}
              >
                Bok
              </button>
            )}
            <button
              aria-pressed={shot === "garden"}
              onClick={() => setShot("garden")}
            >
              Ogród
            </button>
          </div>
          {!full && (
            <>
              <button
                className={styles.enlarge}
                aria-label="Powiększ wizualizację"
                aria-haspopup="dialog"
                onClick={() => {
                  expand(true);
                  setZoom(window.matchMedia("(orientation: portrait)").matches);
                  dialog.current?.showModal();
                }}
              >
                <Expand size={18} />
              </button>
            </>
          )}
        </div>
      </div>
    );
  }
  return (
    <>
      {view(false)}
      <dialog
        className={styles.expanded}
        ref={dialog}
        onClose={() => expand(false)}
        aria-label={"Wizualizacja " + house.name}
        onKeyDown={(e) => {
          if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
            e.preventDefault();
            const delta = e.key === "ArrowLeft" ? -1 : 1;
            setShot(
              views[
                (views.indexOf(shot) + delta + views.length) % views.length
              ],
            );
          }
        }}
      >
        {expanded && view(true)}
      </dialog>
    </>
  );
}
