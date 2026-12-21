"use client";
import { useRef, useState, type ReactNode } from "react";
import Image from "next/image";
import { ChevronDown, Maximize2, X, ZoomIn, ZoomOut } from "lucide-react";
import type { House } from "./data";
import { LayoutOptions } from "./LayoutPicker";
import css from "./Plans.module.css";

export default function Plans({
  h,
  overview,
  children,
}: {
  h: House;
  overview: ReactNode;
  children: ReactNode;
}) {
  const [level, setLevel] = useState(0);
  const [variant, setVariant] = useState(0);
  const [view, setView] = useState(0);
  const dialog = useRef<HTMLDialogElement>(null);
  const { plans, mode, canShow3D } = floorPlans(h, variant, view);

  const shape =
    h.levels === 1
      ? "wide"
      : ["prenovi-113", "prenovi-166"].includes(h.slug)
        ? "tall"
        : "square";
  return (
    <div className={"wrap " + css.layout}>
      <div className={css.stack}>
        {overview}
        <details open className={css.list}>
          <summary>
            Pomieszczenia i metraże <ChevronDown size={20} />
          </summary>
          <div className={css.roomGroups}>
            {plans.map(({ label, rooms }) => (
              <div key={label}>
                {plans.length > 1 && <h3>{label}</h3>}
                <dl>
                  {rooms.map((r, j) => {
                    const split = r.lastIndexOf(" ");
                    return (
                      <div key={j}>
                        <dt>{r.slice(0, split)}</dt>
                        <dd>{r.slice(split + 1)} m²</dd>
                      </div>
                    );
                  })}
                </dl>
              </div>
            ))}
          </div>
        </details>
        {children}
      </div>
      <section id="rzuty" className={css.plans} aria-labelledby="plans-heading">
        <div className={css.top}>
          <h2 id="plans-heading">
            {h.levels > 1 || h.variants.length ? "Rzuty domu" : "Rzut domu"}
          </h2>
          {h.slug === "master-120" && (
            <a className="btn dark" href="/konfigurator/master-120/#wnetrze">
              Zobacz wnętrze 3D
            </a>
          )}
          {canShow3D && (
            <div className={css.tabs} role="group" aria-label="Widok rzutu">
              {["2D", "3D"].map((name, j) => (
                <button
                  key={name}
                  aria-pressed={view === j}
                  onClick={() => setView(j)}
                >
                  {name}
                </button>
              ))}
            </div>
          )}
          {h.variants.length > 0 && (
            <LayoutOptions
              variants={h.variants}
              active={variant}
              onChange={setVariant}
            />
          )}
        </div>
        <div className={css.drawings} data-shape={shape}>
          {plans.map((item, i) => (
            <button
              type="button"
              className={"plan " + css.drawing}
              key={item.label}
              aria-label={"Powiększ rzut · " + item.description}
              onClick={() => {
                setLevel(i);
                dialog.current?.showModal();
              }}
            >
              <span className={css.caption}>
                {plans.length > 1 && item.label}
                <span className={css.expand}>
                  <Maximize2 size={16} />
                </span>
              </span>
              <span
                className={css.art}
                data-padded={
                  !mode && ["prenovi-87", "prenovi-130"].includes(h.slug)
                }
              >
                <Image
                  unoptimized
                  key={item.src}
                  src={item.src}
                  alt={item.description}
                  fill
                />
              </span>
            </button>
          ))}
        </div>
        <PlanViewer
          dialog={dialog}
          plans={plans}
          h={h}
          level={level}
          setLevel={setLevel}
        />
      </section>
    </div>
  );
}
function floorPlans(h: House, variant: number, view: number) {
  const start = variant * h.levels;
  const floors = h.plans.slice(start, start + h.levels);
  const canShow3D = floors.every((images) => images.length > 1);
  const mode = canShow3D ? view : 0;
  const plans = floors.map((images, i) => {
    const label = i ? "Piętro" : "Parter";
    return {
      label,
      src: "/" + h.slug + "-" + images[mode] + ".webp",
      description: [
        h.name,
        label,
        h.variants[variant],
        mode ? "Widok 3D" : "Rzut 2D",
      ]
        .filter(Boolean)
        .join(" · "),
      rooms: h.floors[start + i],
    };
  });

  return { plans, mode, canShow3D };
}
export function FloorPreview({
  house,
  layout,
}: {
  house: House;
  layout: string;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [level, setLevel] = useState(0);
  const variant = Math.max(0, house.variants.indexOf(layout));
  const { plans } = floorPlans(house, variant, 1);
  return (
    <>
      <button
        className={css.openFloor}
        type="button"
        aria-haspopup="dialog"
        onClick={() => dialog.current?.showModal()}
      >
        <Maximize2 size={16} />
        Rzuty domu
      </button>
      <PlanViewer
        dialog={dialog}
        plans={plans}
        h={house}
        level={level}
        setLevel={setLevel}
      />
    </>
  );
}
function PlanViewer({
  dialog,
  plans,
  h,
  level,
  setLevel,
}: {
  dialog: React.RefObject<HTMLDialogElement | null>;
  plans: ReturnType<typeof floorPlans>["plans"];
  h: House;
  level: number;
  setLevel: (i: number) => void;
}) {
  const { src, description, label: floor } = plans[level];
  const [zoom, setZoom] = useState(1);
  const canvas = useRef<HTMLDivElement>(null);
  function changeZoom(next: number) {
    const el = canvas.current!;
    const x = (el.scrollLeft + el.clientWidth / 2) / el.scrollWidth;
    const y = (el.scrollTop + el.clientHeight / 2) / el.scrollHeight;
    setZoom(next);
    requestAnimationFrame(() => {
      el.scrollTo({
        left: x * el.scrollWidth - el.clientWidth / 2,
        top: y * el.scrollHeight - el.clientHeight / 2,
        behavior: "instant",
      });
    });
  }

  return (
    <dialog
      ref={dialog}
      className={css.viewer}
      aria-label={description}
      onClose={() => setZoom(1)}
      onClick={(event) => {
        if (event.target === event.currentTarget) dialog.current?.close();
      }}
    >
      <div className={css.toolbar}>
        <strong>
          {h.name} · {floor}
        </strong>
        <button
          aria-label="Oddal rzut"
          disabled={zoom === 1}
          onClick={() => changeZoom(zoom - 1)}
        >
          <ZoomOut size={20} />
        </button>
        <button
          aria-label="Przybliż rzut"
          disabled={zoom === 4}
          onClick={() => changeZoom(zoom + 1)}
        >
          <ZoomIn size={20} />
        </button>
        <button
          aria-label="Zamknij rzut"
          onClick={() => dialog.current?.close()}
        >
          <X size={21} />
        </button>
      </div>
      {plans.length > 1 && (
        <div className={css.levels} role="group" aria-label="Kondygnacja">
          {plans.map(({ label }, i) => (
            <button
              type="button"
              key={label}
              aria-pressed={i === level}
              onClick={() => {
                setLevel(i);
                setZoom(1);
              }}
            >
              {label}
            </button>
          ))}
        </div>
      )}
      <div
        ref={canvas}
        className={css.canvas}
        tabIndex={0}
        aria-label="Powiększony rzut"
      >
        <div style={{ width: zoom * 100 + "%", height: zoom * 100 + "%" }}>
          <Image
            unoptimized
            src={src}
            alt={description}
            fill
            draggable={false}
          />
        </div>
      </div>
    </dialog>
  );
}
