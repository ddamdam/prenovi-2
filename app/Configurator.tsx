"use client";

import { useState, useRef, useEffect, useMemo } from "react";
import { usePresentation } from "./EngineCompare";
import { FloorPreview } from "./Plans";
import HousePicker, { type RecentHouse } from "./HousePicker";
import { houses, type House } from "./data";
import HousePreview, {
  preloadMaster120,
  FinishSample,
  Scene,
} from "./HousePreview";
import { preloadCinema } from "./CinemaPhoto";
import { StarterSample } from "./Studio87";
import { FinishProduct } from "./FinishProduct";
import {
  elevations,
  previewRatio,
  master113Preset,
  silverBrick,
  type View,
} from "./elevations";
import LayoutPicker from "./LayoutPicker";
import ProjectGallery from "./ProjectGallery";
import { ConfigSummary } from "./ConfigSummary";
import { Form } from "./ui";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowUpRight,
  Info,
  ArrowLeft,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Minus,
  Plus,
  RotateCcw,
  Slash,
  ArrowRight,
  ClipboardList,
  CarFront,
  Snowflake,
  PanelsTopLeft,
  Zap,
  ThermometerSun,
  X,
} from "lucide-react";
import type { Finish, createStarter } from "./starterScene";
import styles from "./Configurator.module.css";

const joinery = [
  ["Grafit", "#373c3e"],
  ["Dąb", "#996c45"],
  ["Biel", "#faf9f2"],
] as const;
const groups = {
  roof: {
    id: "roof",
    title: "Kolor pokrycia",
    values: [
      ["Grafit", "#676b6c"],
      ["Cegła", "#b6563c"],
      ["Brąz", "#714f40"],
    ],
  },
  plaster: {
    id: "plaster",
    title: "Kolor tynku",
    values: [
      ["Biel", "#fcfaf4"],
      ["Piasek", "#e6ceab"],
      ["Szary", "#b6b5b1"],
    ],
  },
  cladding: {
    id: "cladding",
    title: "Wykończenie wejścia",
    values: [
      ["Tynk", "stucco"],
      ["HPL · dąb", "wood"],
      ["Klinkier", "brick"],
    ],
  },
  frames: {
    id: "frames",
    title: "Kolor okien",
    values: joinery,
  },
  entry: { id: "entry", title: "Kolor drzwi wejściowych", values: joinery },
  gutter: {
    id: "gutter",
    title: "Orynnowanie",
    values: [
      ["Grafit", "#42464a"],
      ["Srebro", "#adb2b4"],
      ["Brąz", "#79543b"],
    ],
  },
  profile: {
    id: "profile",
    title: "Wzór pokrycia",
    values: [
      ["Dachówka", "tile"],
      ["Blacha na rąbek", "seam"],
    ],
  },
  deck: {
    id: "deck",
    title: "Taras",
    values: [
      ["Modrzew", "#c79763"],
      ["Orzech", "#805637"],
      ["Bez tarasu", "none"],
    ],
  },
} as const;
type OptionGroup = (typeof groups)[keyof typeof groups];
const included = "+0 zł";
const quoteNeeded = "Do wyceny";

function StandardItem({ label }: { label: string }) {
  return (
    <p className={styles.standardItem}>
      <Check size={16} aria-hidden />
      {label}
      <strong>{included}</strong>
    </p>
  );
}

const steps = ["Elewacja", "Dach", "Stolarka", "Dodatki"];
const extras = [
  { icon: CarFront, title: "Garaż" },
  { icon: Snowflake, title: "Klimatyzacja" },
  { icon: PanelsTopLeft, title: "Zmiana układu ścian działowych" },
  { icon: Zap, title: "Zmiany w instalacji elektrycznej" },
  { icon: ThermometerSun, title: "Pompa ciepła z podłogówką" },
];
const initialFinish = (house: House) => ({
  entry: 0,
  gutter: 0,
  profile: [
    "prenovi-130",
    "prenovi-156",
    "master-120",
    "prenovi-113",
    "prenovi-166",
    "master-160k",
  ].includes(house.slug)
    ? 1
    : 0,
  cladding: [
    "master-120",
    "master-160k",
    "prenovi-160",
    "prenovi-113",
    "prenovi-156",
  ].includes(house.slug)
    ? 1
    : 0,
  roof: 0,
  plaster: 0,
  frames: 0,
  deck: 0,
});
const initialAngle = 32;
const normalize = (angle: number) => ((angle % 360) + 360) % 360;

const draftKey = "prenovi:konfiguracja:v1";
const changedFrames = "Zmiana rodzaju stolarki";
function addonNames(house: House) {
  const starter = house.name.startsWith("STARTER");
  return [
    ...extras.slice(0, starter ? 5 : 4).map((x) => x.title),
    ...(starter ? [changedFrames] : []),
  ];
}
const keys = [
  "plaster",
  "cladding",
  "roof",
  "profile",
  "gutter",
  "frames",
  "entry",
  "deck",
] as const;

function decode(house: House, code: string | null) {
  if (!code || !/^v1(?:\.\d{1,2}){12}$/.test(code)) return;
  const values = code.split(".").slice(1).map(Number);
  const next = initialFinish(house);
  for (const [i, k] of keys.entries()) {
    const index = values[i];
    if (
      index >= groups[k].values.length &&
      !(
        k === "cladding" &&
        house.slug === "prenovi-113" &&
        index === silverBrick
      )
    )
      return;
    next[k] = index;
  }
  const [roof, deck, plan, bits] = values.slice(keys.length);
  if (
    roof > 1 ||
    deck > 1 ||
    plan > house.variants.length ||
    bits >= 2 ** addonNames(house).length
  )
    return;

  return {
    choice: next,
    roof: !!roof,
    deck: !!deck,
    layout: house.variants[plan - 1] || "",
    addons: addonNames(house).filter((_, i) => bits & (1 << i)),
  };
}

function readDraft() {
  try {
    const saved = JSON.parse(localStorage.getItem(draftKey) || "null");
    const house = houses.find((h) => h.slug === saved?.slug);
    if (!house || typeof saved.code !== "string") return;
    const draft = decode(house, saved.code);
    if (!draft) return;
    const step =
      Number.isInteger(saved.step) && steps[saved.step]
        ? Number(saved.step)
        : 0;
    const shot: View =
      saved.shot === "garden"
        ? "garden"
        : saved.shot === "side" && elevations[house.slug]?.side
          ? "side"
          : saved.shot === "angle" &&
              house.slug === "prenovi-113" &&
              draft.choice.cladding === silverBrick
            ? "angle"
            : "front";
    return { house, ...draft, step, shot };
  } catch {
    return;
  }
}

export default function Configurator({
  house,
  chooseHouse = false,
}: {
  house: House;
  chooseHouse?: boolean;
}) {
  const [picker, setPicker] = useState<"initial" | "change" | null>(null);
  const [recent, setRecent] = useState<RecentHouse>();
  const [ready, setReady] = useState(false);
  const lastCode = useRef<string | null>(null);
  const edited = useRef(false);
  const deckAngle = ["prenovi-87", "master-120"].includes(house.slug)
    ? 115
    : house.slug === "prenovi-102"
      ? 65
      : 155;
  const flat = house.slug === "prenovi-160";
  const roofLabel = flat ? "Obróbka dachu" : groups.roof.title;
  const defaults = initialFinish(house);
  const [choice, select] = useState(defaults);
  const [layout, setLayout] = useState("");
  const hasLayouts = house.variants.length > 0;
  const [choosingLayout, setChoosingLayout] = useState(false);
  const [requested, request] = useState({ roof: false, deck: false });
  const quote = useRef<HTMLDialogElement>(null);
  const [quoteShot, setQuoteShot] = useState<View | null>(null);
  const [state, mode] = useState<"loading" | "model" | "gallery">("loading");
  const [angle, angleLabel] = useState(initialAngle);
  const [zoom, setZoom] = useState(1);
  const canvas = useRef<HTMLCanvasElement>(null);
  const engine = useRef<ReturnType<typeof createStarter> | null>(null);
  const pointer = useRef<{ id: number; x: number; angle: number } | null>(null);
  const view = useRef({
    angle: initialAngle,
    zoom: 1,
    frame: 0,
    elevation: 0,
    target: initialAngle,
  });
  const [step, advance] = useState(0);
  const [collapsed, setCollapsed] = useState(false);
  const [review, setReview] = useState(false);
  const [inspectModel, setInspectModel] = useState(false);
  const orbitControl = useRef<((frame: number) => void) | null>(null);
  const views = elevations[house.slug];
  const hasSide = !!views?.side;
  const isStarter87 = house.slug === "prenovi-87";
  const isMaster113 = house.slug === "prenovi-113";
  const hasBrick = isMaster113 && choice.cladding === silverBrick;
  const matchesPreset =
    hasBrick &&
    Object.entries(master113Preset).every(
      ([key, value]) => choice[key as keyof typeof master113Preset] === value,
    );
  const [shot, setShot] = useState<View>("front");
  const [entrance, setEntrance] = useState(false);
  const showPreview = !inspectModel;
  const master120 = house.slug === "master-120";
  const unreal = master120 && inspectModel;
  const loadModel = !master120 && (!showPreview || state !== "loading");
  function displayModel(visible: boolean) {
    setInspectModel(visible);
    if (master120)
      history.replaceState(
        history.state,
        "",
        location.pathname + location.search + (visible ? "#360" : ""),
      );
  }
  function applyBrickPreset() {
    select((prev) => ({ ...prev, ...master113Preset }));
    request((prev) => ({ ...prev, roof: false }));
  }
  useEffect(() => {
    if (window.location.hash === "#360") {
      const angle =
        house.slug === "master-120" || house.name.startsWith("STARTER")
          ? 112
          : 202;
      view.current.target = view.current.angle = angle;
      angleLabel(angle);
      setInspectModel(true);
    }
    if (window.location.hash === "#wizualizacja") setReview(true);
    if (isMaster113 && window.location.hash === "#jasna-cegla") {
      applyBrickPreset();
      setShot("angle");
    }
    if (house.slug === "master-120") {
      const openOrbit = () => {
        const hash = window.location.hash;
        if (hash === "#360" || hash === "#unreal") displayModel(true);
        if (hash === "#2d" || !hash) setInspectModel(false);
      };
      openOrbit();
      window.addEventListener("hashchange", openOrbit);
      return () => window.removeEventListener("hashchange", openOrbit);
    }
  }, [isMaster113, house.slug, house.name]);
  useEffect(() => {
    if (house.slug === "master-120") preloadMaster120();
    else if (!isStarter87) preloadCinema(house.slug, hasSide);
  }, [house.slug, hasSide, isStarter87]);
  const [addons, toggle] = useState<string[]>([]);
  const starter = house.name.startsWith("STARTER");
  const joineryLabel = starter ? "Stolarka PCV" : "Stolarka aluminiowa";
  const customJoinery = addons.includes(changedFrames);
  // Standard wykonania (*-1.pdf) defines these options, independently of the preview defaults.
  function optionPrice(id: OptionGroup["id"], index: number) {
    if (id === "frames")
      return !customJoinery && (index === 0 || index === 2)
        ? included
        : quoteNeeded;
    if (id === "entry") return index === 0 ? included : quoteNeeded;
    if (id === "profile")
      return index === (starter ? 0 : 1) ? included : quoteNeeded;
    if (id === "cladding") return index === 0 ? included : quoteNeeded;
  }
  function optionName(g: OptionGroup, index: number) {
    if (g.id === "profile" && starter && index === 0) return "Blachodachówka";
    return g.values[index][0];
  }
  const roofOptions: OptionGroup[] = flat
    ? [groups.roof, groups.gutter]
    : [groups.roof, groups.profile, groups.gutter];
  const describe = (g: OptionGroup) => {
    const index = choice[g.id];
    const price = optionPrice(g.id, index);
    return (
      (g.id === "roof" ? roofLabel : g.title) +
      " – " +
      optionName(g, index) +
      (price ? " · " + price : "")
    );
  };
  const addOnLabels = addonNames(house);
  const encoded = [
    "v1",
    ...keys.map((k) => choice[k]),
    Number(requested.roof),
    Number(requested.deck),
    house.variants.indexOf(layout) + 1,
    addOnLabels.reduce((n, x, i) => (addons.includes(x) ? n + (1 << i) : n), 0),
  ].join(".");
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const shared = decode(house, params.get("wariant"));
    const entranceFinish = params.get("wejscie");
    const saved = chooseHouse || params.has("wznow") ? readDraft() : undefined;
    const resume =
      params.has("wznow") && saved?.house.slug === house.slug
        ? saved
        : undefined;
    const config = shared || resume;
    if (config) {
      select(config.choice);
      request({ roof: config.roof, deck: config.deck });
      setLayout(config.layout);
      toggle(config.addons);
      if (shared) setReview(true);
      else if (resume) {
        edited.current = true;
        setShot(resume.shot);
        go(resume.step);
      }
    } else if (
      isStarter87 &&
      entranceFinish &&
      /^[0-2]$/.test(entranceFinish)
    ) {
      select((prev) => ({ ...prev, cladding: Number(entranceFinish) }));
    } else if (location.hash !== "#wizualizacja") {
      if (chooseHouse) {
        setRecent(saved);
        setPicker("initial");
      } else if (hasLayouts) setChoosingLayout(true);
    }
    setReady(true);
  }, [house, chooseHouse]);

  // Viewing a model or a shared link must not overwrite an unfinished project.
  useEffect(() => {
    if (!ready) return;
    if (lastCode.current !== null && lastCode.current !== encoded)
      edited.current = true;
    lastCode.current = encoded;
    if (!edited.current) return;
    try {
      localStorage.setItem(
        draftKey,
        JSON.stringify({ slug: house.slug, code: encoded, step, shot }),
      );
    } catch {
      // The configurator also works without persistent browser storage.
    }
  }, [ready, encoded, step, shot, house.slug]);
  const summaries = [
    [
      describe(groups.plaster),
      hasBrick
        ? "Front – jasna cegła na piętrze, szara przy wejściu i dębowe panele (do potwierdzenia)"
        : describe(groups.cladding),
    ],
    requested.roof
      ? [...roofOptions.map(describe), "Do potwierdzenia przez Prenovi"]
      : ["Według projektu · " + included],
    [
      ...(!customJoinery ? [joineryLabel + " · " + included] : []),
      describe(groups.frames),
      describe(groups.entry),
      ...addons.filter((x) => x === changedFrames),
    ],
    [
      ...(requested.deck
        ? [describe(groups.deck) + " (do potwierdzenia)"]
        : []),
      ...addons.filter((x) => x !== changedFrames),
    ],
  ];
  const reviewGroups = steps.map((title, i) => ({ title, rows: summaries[i] }));
  if (hasLayouts)
    reviewGroups.unshift({
      title: "Układ domu",
      rows: [layout || "Do ustalenia"],
    });
  const chosen = [
    ...(layout ? ["Układ – " + layout] : []),
    ...summaries[0],
    ...(requested.roof
      ? ["Dach (do potwierdzenia) – " + roofOptions.map(describe).join(", ")]
      : []),
    ...summaries[2],
    ...summaries[3],
  ].join("\n");
  const panel = useRef<HTMLDivElement>(null);
  const section = useRef<HTMLElement>(null);

  function showView(direction: number, magnification = 1, elevation = 0) {
    if (showPreview || state !== "model") return;
    const from = view.current.angle;
    setZoom(magnification);
    rotate(
      from + normalize(direction - from + 180) - 180,
      true,
      magnification,
      elevation,
    );
  }
  function go(index: number) {
    setCollapsed(false);
    advance(index);
    requestAnimationFrame(() => {
      const el = panel.current;
      const part = el?.querySelector<HTMLElement>('[data-open="true"]');
      if (el && part)
        el.scrollTop =
          index === 0
            ? 0
            : part.getBoundingClientRect().top -
              el.getBoundingClientRect().top +
              el.scrollTop -
              6;
    });
    if (section.current && section.current.getBoundingClientRect().top < 0)
      section.current.scrollIntoView({ block: "start", behavior: "instant" });
  }
  function toggleExtra(title: string) {
    toggle((prev) =>
      prev.includes(title) ? prev.filter((x) => x !== title) : [...prev, title],
    );
  }
  function reset() {
    edited.current = false;
    lastCode.current = null;
    if (readDraft()?.house.slug === house.slug) {
      try {
        localStorage.removeItem(draftKey);
      } catch {
        // Reset the visible configuration even if storage is blocked.
      }
    }
    setEntrance(false);
    setShot("front");
    displayModel(false);
    select(defaults);
    setLayout("");
    if (hasLayouts) setChoosingLayout(true);
    request({ roof: false, deck: false });
    toggle([]);
    setZoom(1);
    rotate(state === "gallery" ? 0 : initialAngle, false, 1, 0);
    go(0);
  }
  const finish = useMemo(
    () =>
      Object.fromEntries(
        Object.values(groups).map((g) => [
          g.id,
          g.id === "cladding" && hasBrick
            ? "silverBrick"
            : g.values[choice[g.id]][1],
        ]),
      ) as Finish,
    [choice, hasBrick],
  );
  const finishRef = useRef(finish);
  useEffect(() => {
    finishRef.current = finish;
    if (showPreview) return;
    engine.current?.paint(finish);
    engine.current?.render(
      view.current.angle,
      view.current.zoom,
      view.current.elevation,
    );
  }, [choice, showPreview]);
  useEffect(() => {
    if (!loadModel) return;
    const el = canvas.current!,
      v = view.current;
    let active = true;
    function fail() {
      if (active) {
        mode("gallery");
        angleLabel(0);
      }
    }
    const ro = new ResizeObserver(() => {
      engine.current?.resize();
      engine.current?.render(v.angle, v.zoom, v.elevation);
    });
    el.addEventListener("webglcontextlost", fail);
    import("./starterScene")
      .then(({ createStarter }) => {
        if (!active) return;
        if (!el.getContext("webgl2", { antialias: true })) return fail();
        const scene = createStarter(el, house.slug);
        engine.current = scene;
        scene.resize();
        scene.paint(finishRef.current);
        scene.render(v.angle, v.zoom, v.elevation);
        ro.observe(el);
        mode("model");
      })
      .catch(fail);
    return () => {
      active = false;
      cancelAnimationFrame(v.frame);
      el.removeEventListener("webglcontextlost", fail);
      ro.disconnect();
      engine.current?.dispose();
      engine.current = null;
    };
  }, [house.slug, loadModel]);
  function rotate(
    target: number,
    animate = true,
    z = zoom,
    elevation = view.current.elevation,
  ) {
    const v = view.current;
    cancelAnimationFrame(v.frame);
    if (state === "gallery") {
      angleLabel(normalize(Math.round(target / 90) * 90));
      return;
    }
    v.target = target;
    const from = v.angle,
      start = performance.now(),
      fromZoom = v.zoom,
      fromHeight = v.elevation;
    const smooth =
      animate &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches &&
      !section.current?.querySelector(
        "button:focus-visible,canvas:focus-visible",
      );
    const distance = Math.abs(target - from);
    // Let long camera moves accelerate from rest instead of throwing the
    // entire rotation into the first few frames of a short button easing.
    const orbit = distance > 60;
    const duration = orbit ? Math.min(850, 330 + distance * 3) : 240;
    function step(now: number) {
      const t = smooth ? Math.max(0, Math.min(1, (now - start) / duration)) : 1;
      const mix = orbit ? t * t * (3 - 2 * t) : 1 - (1 - t) ** 3;
      v.angle = from + (target - from) * mix;
      v.elevation = fromHeight + (elevation - fromHeight) * mix;
      v.zoom = fromZoom + (z - fromZoom) * mix;
      engine.current?.render(v.angle, v.zoom, v.elevation);
      angleLabel(normalize(Math.round(v.angle)));
      if (t < 1) v.frame = requestAnimationFrame(step);
    }
    v.frame = requestAnimationFrame(step);
  }
  function turn(d: number) {
    if (state === "gallery") {
      rotate(angle + d * 90);
      return;
    }
    const a = view.current.target;
    rotate((d > 0 ? Math.floor(a / 45) + 1 : Math.ceil(a / 45) - 1) * 45);
  }
  function scale(n: number) {
    const z = Math.max(0.8, Math.min(1.6, Math.round((zoom + n) * 10) / 10));
    setZoom(z);
    rotate(view.current.target, true, z);
  }
  function options(g: OptionGroup) {
    const photoSample = isStarter87 || house.slug === "master-120";
    return (
      <fieldset key={g.id} data-group={g.id}>
        <legend>{g.id === "roof" ? roofLabel : g.title}</legend>
        <div className={styles.choices}>
          {g.values.map(([, color], i) => {
            const name = optionName(g, i);
            const price = optionPrice(g.id, i);
            return (
              <button
                key={name}
                aria-label={name}
                aria-description={price}
                aria-pressed={choice[g.id] === i}
                onClick={() => {
                  select({ ...choice, [g.id]: i });
                  if (step === 1) request({ ...requested, roof: true });
                  if (g.id === "deck") request({ ...requested, deck: true });
                }}
              >
                <span
                  data-tint={
                    g.id === "cladding" && i === 0 ? choice.plaster : undefined
                  }
                  data-sample={
                    g.id === "cladding" || g.id === "profile" ? color : g.id
                  }
                  style={{
                    backgroundColor:
                      g.id === "cladding" || g.id === "profile"
                        ? undefined
                        : color === "none"
                          ? "#f7f6f2"
                          : color,
                  }}
                >
                  {color === "none" && <Slash size={14} />}
                  {(g.id === "frames" ||
                    g.id === "entry" ||
                    g.id === "gutter" ||
                    (g.id === "deck" && color !== "none") ||
                    (!photoSample &&
                      (g.id === "roof" || g.id === "profile"))) && (
                    <FinishProduct
                      part={g.id}
                      color={
                        g.id === "profile"
                          ? groups.roof.values[choice.roof][1]
                          : color
                      }
                      oak={
                        g.id === "deck" ||
                        ((g.id === "frames" || g.id === "entry") && i === 1)
                      }
                      seam={g.id === "profile" ? i === 1 : choice.profile === 1}
                      flat={flat && g.id === "roof"}
                    />
                  )}
                  {isStarter87 &&
                    (g.id === "profile" ||
                      g.id === "roof" ||
                      g.id === "cladding") && (
                      <StarterSample group={g.id} choice={choice} index={i} />
                    )}
                  {house.slug === "master-120" &&
                    (g.id === "profile" ||
                      g.id === "roof" ||
                      g.id === "cladding") && (
                      <FinishSample group={g.id} choice={choice} index={i} />
                    )}
                </span>
                {name}
                {price && (
                  <small
                    className={styles.optionPrice}
                    data-included={price === included}
                  >
                    {price}
                  </small>
                )}
                {choice[g.id] === i && <Check size={16} />}
              </button>
            );
          })}
        </div>
      </fieldset>
    );
  }
  const presentation = usePresentation({
    slug: house.slug,
    inline: inspectModel,
    fallback: state === "gallery",
    control: orbitControl,
    finish,
    onBack: () => displayModel(false),
    configure: () => {
      if (inspectModel) return;
      if (master120) {
        setEntrance(false);
        displayModel(true);
        return;
      }

      const v = view.current;
      cancelAnimationFrame(v.frame);
      v.target = v.angle =
        shot === "garden"
          ? deckAngle
          : shot === "side"
            ? 90
            : shot === "angle"
              ? 330
              : initialAngle;
      v.elevation = 0;
      v.zoom = 1;
      setZoom(1);
      angleLabel(state === "gallery" ? 0 : v.angle);
      setEntrance(false);
      displayModel(true);
    },
  });
  const gallery = (
    house.slug === "prenovi-87" ? [1, 4, 3, 2] : [1, 2, 3, 4]
  ).map((n) => house.slug + "-" + n);
  return (
    <>
      {presentation.header}
      <section
        ref={section}
        className={styles.config}
        data-configurator=""
        data-cinema={showPreview || unreal}
        data-studio={isStarter87}
      >
        <div className={styles.render} data-tour-controls={master120}>
          <div className={styles.label}>
            <h1>
              <button
                type="button"
                className={styles.model}
                aria-label={"Wybierz model domu · " + house.name}
                aria-haspopup="dialog"
                onClick={() => setPicker("change")}
              >
                {house.name}
                <ChevronDown size={22} />
              </button>
            </h1>
            {!unreal && !showPreview && (
              <span>
                {house.area} m² · {house.type.toLowerCase()} · {house.bedrooms}{" "}
                sypialnie
              </span>
            )}
          </div>
          <ProjectGallery house={house} />
          {presentation.orbit}
          {house.levels > 1 && <FloorPreview house={house} layout={layout} />}
          {!master120 && (
            <div className={styles.viewport} inert={showPreview}>
              <canvas
                ref={canvas}
                tabIndex={state === "model" ? 0 : -1}
                className={styles.canvas}
                aria-label="Obracaj dom, przeciągając w poziomie lub używając strzałek w lewo i w prawo."
                onPointerDown={(e) => {
                  if (!e.isPrimary || e.button !== 0) return;
                  e.currentTarget.setPointerCapture(e.pointerId);
                  cancelAnimationFrame(view.current.frame);
                  pointer.current = {
                    id: e.pointerId,
                    x: e.clientX,
                    angle: view.current.angle,
                  };
                }}
                onPointerMove={(e) => {
                  const p = pointer.current;
                  if (p && p.id === e.pointerId)
                    rotate(
                      p.angle +
                        ((p.x - e.clientX) * 280) / e.currentTarget.clientWidth,
                      false,
                    );
                }}
                onLostPointerCapture={() => (pointer.current = null)}
                onKeyDown={(e) => {
                  if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
                    e.preventDefault();
                    turn(e.key === "ArrowRight" ? 1 : -1);
                  }
                }}
              />
              {state === "loading" && (
                <div className={styles.loading} role="status">
                  Przygotowuję model 3D…
                </div>
              )}
              {state === "gallery" && (
                <div className={styles.photo}>
                  <Image
                    src={"/" + gallery[Math.round(angle / 90) % 4] + ".webp"}
                    fill
                    sizes="100vw"
                    alt={"Elewacja " + house.name}
                  />
                </div>
              )}
              {state !== "loading" && (
                <div className={styles.controls}>
                  <div className={styles.pager}>
                    <button onClick={() => turn(-1)} aria-label="Obróć w lewo">
                      <ChevronLeft />
                    </button>
                    <output aria-label="Kąt obrotu">{angle}°</output>
                    <button onClick={() => turn(1)} aria-label="Obróć w prawo">
                      <ChevronRight />
                    </button>
                  </div>
                  {state === "model" && (
                    <div className={styles.zoom}>
                      <button
                        aria-label="Pomniejsz"
                        disabled={zoom <= 0.8}
                        onClick={() => scale(-0.2)}
                      >
                        <Minus />
                      </button>
                      <button
                        aria-label="Powiększ"
                        disabled={zoom >= 1.6}
                        onClick={() => scale(0.2)}
                      >
                        <Plus />
                      </button>
                    </div>
                  )}
                </div>
              )}

              <div className={styles.tip}>
                {state === "model"
                  ? "Przeciągnij, aby obrócić dom"
                  : state === "gallery"
                    ? "Obrót 360° wymaga WebGL 2. Zmiany zobaczysz w widoku 2D."
                    : ""}
              </div>
            </div>
          )}
          {showPreview && (
            <HousePreview
              house={house}
              hasAngle={matchesPreset || shot === "angle"}
              choice={
                shot === "angle" ? { ...choice, ...master113Preset } : choice
              }
              shot={shot}
              setShot={(next) => {
                setShot(next);
                setEntrance(false);
              }}
              entrance={entrance}
            />
          )}
        </div>
        <div className={styles.panel}>
          <div ref={panel} className={styles.scroll}>
            {showPreview && shot === "angle" && !matchesPreset && (
              <div className={styles.presetNotice}>
                Skos pokazuje zestaw „Jasna cegła i dąb”.
                <button onClick={() => setShot("front")}>
                  Pokaż moje zmiany od frontu <ArrowRight size={16} />
                </button>
              </div>
            )}
            <div className={styles.top}>
              <h2>Skonfiguruj dom</h2>
              <button onClick={reset}>
                <RotateCcw size={15} /> Resetuj
              </button>
            </div>
            {hasLayouts && (
              <button
                type="button"
                className={styles.layoutChoice}
                onClick={() => setChoosingLayout(true)}
              >
                <PanelsTopLeft size={21} />
                <span>
                  <strong>Układ domu</strong>
                  {layout || "Wybierz układ"}
                </span>
                <ChevronRight size={18} />
              </button>
            )}
            {steps.map((label, i) => (
              <div
                className={styles.part}
                key={label}
                data-open={!collapsed && step === i}
              >
                <button
                  type="button"
                  className={styles.partTitle}
                  aria-label={label}
                  aria-expanded={!collapsed && step === i}
                  aria-controls={"finish-" + i}
                  onClick={() =>
                    step === i && !collapsed ? setCollapsed(true) : go(i)
                  }
                >
                  <span>{i + 1}</span>
                  <strong>{label}</strong>
                  {(collapsed || step !== i) && (
                    <small>
                      {
                        [
                          hasBrick
                            ? "Jasna cegła"
                            : groups.plaster.values[choice.plaster][0] +
                              " · " +
                              groups.cladding.values[choice.cladding][0],
                          requested.roof
                            ? groups.roof.values[choice.roof][0]
                            : "Według projektu",
                          choice.frames === choice.entry
                            ? groups.frames.values[choice.frames][0]
                            : groups.frames.values[choice.frames][0] +
                              " · " +
                              groups.entry.values[choice.entry][0],
                          summaries[3].length
                            ? "Wybrano " + summaries[3].length
                            : "Brak",
                        ][i]
                      }
                    </small>
                  )}
                  <ChevronDown size={18} />
                </button>
                <div id={"finish-" + i} hidden={collapsed || step !== i}>
                  {!collapsed && step === i && (
                    <div className={styles.stage} data-step={step}>
                      {step === 0 && (
                        <>
                          {isMaster113 && (
                            <button
                              type="button"
                              className={styles.preset}
                              aria-pressed={matchesPreset}
                              onClick={applyBrickPreset}
                            >
                              <Image
                                src="/cinema/113/angle-stone.webp"
                                width={90}
                                height={72}
                                alt=""
                              />
                              <span>
                                <strong>Jasna cegła i dąb</strong>
                                <small>
                                  {matchesPreset
                                    ? "Wybrano zestaw"
                                    : "Ustaw elewację, dach, okna i drzwi"}
                                </small>
                              </span>
                              {matchesPreset ? (
                                <Check size={18} />
                              ) : (
                                <ChevronRight size={18} />
                              )}
                            </button>
                          )}
                          {options(groups.plaster)}
                          {options(groups.cladding)}
                          {hasBrick && (
                            <p className={styles.note}>
                              Dostępność jasnej cegły potwierdzi doradca.
                            </p>
                          )}
                        </>
                      )}
                      {step === 1 && (
                        <>
                          {!requested.roof && (
                            <StandardItem label="Dach według projektu" />
                          )}
                          <p className={styles.roofInfo}>
                            {flat
                              ? "Dach płaski"
                              : house.roof.includes("Kopertowy")
                                ? house.roof
                                : "Nachylenie " + house.roof}{" "}
                            · Opcje do potwierdzenia
                          </p>
                          {hasSide && showPreview && shot !== "side" && (
                            <button
                              type="button"
                              className={styles.viewLink}
                              onClick={() => {
                                setShot("side");
                                setEntrance(false);
                              }}
                            >
                              Pokaż dach z boku <ArrowRight size={16} />
                            </button>
                          )}
                          {roofOptions.map(options)}
                          {requested.roof && (
                            <button
                              className={styles.viewLink}
                              onClick={() => {
                                request({ ...requested, roof: false });
                                select({
                                  ...choice,
                                  roof: defaults.roof,
                                  profile: defaults.profile,
                                  gutter: defaults.gutter,
                                });
                              }}
                            >
                              Przywróć dach z projektu · {included}
                            </button>
                          )}
                          {(flat || house.slug === "master-160k") && (
                            <Link
                              className={styles.sheet}
                              href={
                                flat
                                  ? "/konfigurator/master-160k/"
                                  : "/konfigurator/prenovi-160/"
                              }
                            >
                              {flat
                                ? "Zobacz MASTER 160K z dachem kopertowym"
                                : "Zobacz MASTER 160 z płaskim dachem"}
                              <ArrowUpRight size={16} />
                            </Link>
                          )}
                        </>
                      )}
                      {step === 2 && (
                        <>
                          {!customJoinery && (
                            <StandardItem label={joineryLabel} />
                          )}
                          {options(groups.frames)}
                          {options(groups.entry)}
                          {starter && (
                            <label className={styles.extra}>
                              <PanelsTopLeft size={20} />
                              {changedFrames} · {quoteNeeded}
                              <input
                                type="checkbox"
                                checked={customJoinery}
                                onChange={() => toggleExtra(changedFrames)}
                              />
                              <span aria-hidden className={styles.addMark}>
                                {customJoinery ? (
                                  <Check size={15} />
                                ) : (
                                  <Plus size={15} />
                                )}
                              </span>
                            </label>
                          )}
                          <button
                            className={styles.viewLink}
                            onClick={() => {
                              if (unreal) orbitControl.current?.(0);
                              else if (showPreview) {
                                setShot("front");
                                setEntrance(!entrance);
                              } else showView(0, 1.4);
                            }}
                            disabled={
                              !showPreview && !unreal && state !== "model"
                            }
                          >
                            {unreal ? (
                              <>
                                Pokaż wejście od frontu <ArrowRight size={16} />
                              </>
                            ) : (
                              <>
                                {entrance ? (
                                  <Minus size={16} />
                                ) : (
                                  <Plus size={16} />
                                )}
                                {entrance
                                  ? "Pokaż cały dom"
                                  : "Przybliż wejście"}
                              </>
                            )}
                          </button>
                        </>
                      )}
                      {step === 3 && (
                        <>
                          {options(groups.deck)}
                          {(unreal || (showPreview && shot !== "garden")) && (
                            <button
                              type="button"
                              className={styles.viewLink}
                              onClick={() => {
                                if (unreal) return orbitControl.current?.(30);
                                setShot("garden");
                                setEntrance(false);
                              }}
                            >
                              {choice.deck === 2
                                ? "Pokaż widok od ogrodu"
                                : "Pokaż taras od ogrodu"}{" "}
                              <ArrowRight size={16} />
                            </button>
                          )}
                          {!starter && (
                            <StandardItem label="Pompa ciepła z podłogówką" />
                          )}
                          <fieldset className={styles.addons}>
                            <legend>Co uwzględnić w wycenie?</legend>
                            <div>
                              {extras
                                .slice(0, starter ? 5 : 4)
                                .map(({ icon: Icon, title }) => (
                                  <label key={title} className={styles.extra}>
                                    <Icon
                                      size={23}
                                      strokeWidth={1.6}
                                      aria-hidden
                                    />
                                    <span>{title}</span>
                                    <input
                                      type="checkbox"
                                      checked={addons.includes(title)}
                                      onChange={() => toggleExtra(title)}
                                    />
                                    <span
                                      aria-hidden
                                      className={styles.addMark}
                                    >
                                      {addons.includes(title) ? (
                                        <Check size={15} />
                                      ) : (
                                        <Plus size={15} />
                                      )}
                                    </span>
                                  </label>
                                ))}
                            </div>
                            <p>Wybrane dodatki wycenimy osobno.</p>
                          </fieldset>
                        </>
                      )}
                    </div>
                  )}
                </div>
              </div>
            ))}
            {showPreview && (
              <details
                className={styles.visualInfo}
                onToggle={(event) => {
                  const el = panel.current;
                  if (event.currentTarget.open && el)
                    el.scrollTop = el.scrollHeight;
                }}
              >
                <summary>
                  <Info size={15} aria-hidden /> O wizualizacji
                </summary>
                <p>
                  Wizualizację 2D przygotowaliśmy z pomocą AI. Kolory i układ
                  materiałów mogą się różnić od rzeczywistego wykończenia domu.
                </p>
              </details>
            )}
          </div>
        </div>
        <div className={styles.footer}>
          <div className={styles.price}>
            <span>Cena bazowa brutto</span>
            <strong>{house.price} zł</strong>
          </div>
          <div className={styles.pricingInfo}>
            Stan deweloperski · Zmiany wyceniamy osobno
          </div>
          <button
            className={styles.summaryTrigger}
            aria-haspopup="dialog"
            aria-label="Podsumowanie"
            onClick={() => setReview(true)}
          >
            <ClipboardList size={19} />
            <span>Podsumowanie</span>
          </button>
        </div>
        {picker && (
          <HousePicker
            current={picker === "change" ? house : undefined}
            recent={picker === "initial" ? recent : undefined}
            close={() => setPicker(null)}
          />
        )}
        {choosingLayout && hasLayouts && (
          <LayoutPicker
            house={house}
            value={layout}
            choose={setLayout}
            close={() => setChoosingLayout(false)}
          />
        )}
        {review && (
          <ConfigSummary
            house={house}
            choice={choice}
            hasAngle={matchesPreset}
            groups={reviewGroups}
            code={encoded}
            close={() => setReview(false)}
            edit={(index) => {
              setReview(false);
              if (hasLayouts && index === 0) setChoosingLayout(true);
              else go(index - Number(hasLayouts));
            }}
            ask={(view) => {
              setReview(false);
              setQuoteShot(view);
              quote.current?.showModal();
            }}
          />
        )}
        <dialog
          ref={quote}
          data-slide=""
          className={styles.quote}
          aria-labelledby="quote-title"
          onClose={() => setQuoteShot(null)}
          onClick={(event) => {
            if (event.target === event.currentTarget)
              event.currentTarget.close();
          }}
        >
          <div className={styles.quoteHead}>
            <button type="button" onClick={() => quote.current?.close()}>
              <ArrowLeft size={17} /> Wróć do konfiguracji
            </button>
            <h2 id="quote-title">Wycena {house.name}</h2>
          </div>
          <div className={styles.quoteBody}>
            {quoteShot && (
              <div className={styles.quoteHouse}>
                <div
                  className={styles.quotePhoto}
                  style={{ aspectRatio: previewRatio(house.slug) }}
                >
                  <Scene
                    house={house}
                    choice={choice}
                    shot={quoteShot}
                    hasAngle={matchesPreset}
                    full
                    cover
                    onlyActive
                    entrance={false}
                  />
                </div>
                <div className={styles.quoteDetails}>
                  <strong>{house.area} m²</strong>
                  <span>{house.type}</span>
                  <span>{house.bedrooms} sypialnie</span>
                </div>
                <p>{house.description.split(". ")[0].replace(/\.$/, "")}.</p>
              </div>
            )}
            <Form key={house.slug} model={house.name} configuration={chosen} />
          </div>
        </dialog>
      </section>
    </>
  );
}
