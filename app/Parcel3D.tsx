"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import {
  ChevronDown,
  Check,
  Box,
  Minus,
  Move,
  Plus,
  RotateCw,
  Undo2,
  X,
} from "lucide-react";
import ParcelAdvice from "./ParcelAdvice";
import { movePlotRect, type Parcel, type XY } from "./plotGeometry";
import { plotFrame } from "./plotRoof";
import type { House } from "./data";
import type { plotScene } from "./plotScene";
import css from "./Parcel3D.module.css";

type Props = {
  parcel: Parcel;
  model: House;
  initial: XY[];
  rect: XY[];
  changeHouse?: () => void;
  onChange: (rect: XY[]) => void;
};

export default function Parcel3D({
  open,
  setOpen,
  ...props
}: Props & { open: boolean; setOpen: (open: boolean) => void }) {
  return (
    <>
      <button
        className={css.launch}
        type="button"
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
      >
        <Box size={18} /> Zobacz na działce w 3D
      </button>
      {open && <Viewer {...props} close={() => setOpen(false)} />}
    </>
  );
}

function Viewer({
  parcel,
  model,
  initial,
  rect,
  onChange,
  close,
  changeHouse,
}: Props & { close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [consult, showAdvice] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const back = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!consult) return;
    back.current?.focus();
    const desktop = window.matchMedia("(min-width: 911px)");
    const reset = () => {
      if (desktop.matches) showAdvice(false);
    };
    desktop.addEventListener("change", reset);
    return () => desktop.removeEventListener("change", reset);
  }, [consult]);
  function returnToScene() {
    showAdvice(false);
    requestAnimationFrame(() => trigger.current?.focus());
  }
  const surface = useRef<HTMLCanvasElement>(null);
  const north = useRef<HTMLSpanElement>(null);
  const scene = useRef<ReturnType<typeof plotScene> | null>(null);
  const [status, setStatus] = useState<
    "init" | "loading" | "map" | "grid" | "failed"
  >("init");
  const [moving, move] = useState(false);
  const original = useRef(rect);
  const [warning, warn] = useState("");
  const ready = status !== "failed" && status !== "init";
  const { center } = plotFrame(rect, model.slug);
  const quarter = movePlotRect(parcel, rect, center, -Math.PI / 2);
  const place = useEffectEvent((next: XY[]) => {
    if (moving) onChange(next);
  });
  function edit(active: boolean) {
    if (active) original.current = rect;
    scene.current?.edit(active);
    move(active);
    warn("");
    surface.current?.focus({ preventScroll: true });
  }
  function cancelMove() {
    edit(false);
    onChange(original.current);
  }
  const syncPosition = useEffectEvent(() => scene.current?.position(rect));
  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    let stopped = false;
    const failed = () => setStatus("failed");
    const canvas = surface.current!;
    canvas.addEventListener("webglcontextlost", failed);
    import("./plotScene")
      .then(({ plotScene }) => {
        if (stopped) return;
        scene.current = plotScene(
          canvas,
          north.current!,
          parcel,
          model.slug,
          initial,
          (ok) => setStatus(ok ? "map" : "grid"),
          (next) => place(next),
          (blocked) => warn(blocked ? "Za blisko granicy działki" : ""),
        );
        syncPosition();
        setStatus("loading");
      })
      .catch(() => {
        if (!stopped) failed();
      });
    return () => {
      stopped = true;
      canvas.removeEventListener("webglcontextlost", failed);
      scene.current?.dispose();
      scene.current = null;
    };
  }, [parcel, model.slug, initial]);
  useEffect(() => {
    syncPosition();
  }, [rect]);
  function update(next: XY[]) {
    onChange(next);
    move(false);
    warn("");
  }
  return (
    <dialog
      className={css.viewer}
      aria-labelledby="parcel-title"
      ref={dialog}
      onClose={close}
      data-consult={consult}
      onCancel={(e) => {
        if (consult) {
          e.preventDefault();
          returnToScene();
        } else if (moving) {
          e.preventDefault();
          cancelMove();
        }
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) dialog.current?.close();
      }}
    >
      <div className={css.stage} inert={consult}>
        <div className={css.head}>
          <div>
            <h3 id="parcel-title">
              {changeHouse ? (
                <button
                  type="button"
                  aria-label={"Zmień dom, obecnie " + model.name}
                  aria-haspopup="dialog"
                  onClick={changeHouse}
                >
                  {model.name}
                  <ChevronDown size={20} />
                </button>
              ) : (
                model.name
              )}
            </h3>
            <p>
              {parcel.town} · działka {parcel.no}
            </p>
          </div>
          <button
            className={css.close}
            type="button"
            aria-label="Wróć do mapy"
            onClick={() => dialog.current?.close()}
          >
            <X size={21} />
          </button>
        </div>
        <canvas
          ref={surface}
          tabIndex={0}
          data-moving={moving}
          data-map={status}
          aria-label={
            moving
              ? "Przeciągnij dom lub przesuń go strzałkami. Enter zatwierdza, Escape anuluje."
              : "Dom na działce. Przeciągnij w bok lub użyj strzałek w lewo i w prawo, aby obrócić widok."
          }
          onKeyDown={(e) => {
            if (moving) {
              if (e.key === "Enter") edit(false);
              if (e.key.startsWith("Arrow")) {
                e.preventDefault();
                scene.current?.nudge(
                  Number(e.key === "ArrowRight") -
                    Number(e.key === "ArrowLeft"),
                  Number(e.key === "ArrowDown") - Number(e.key === "ArrowUp"),
                );
              }
              return;
            }
            if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
              e.preventDefault();
              scene.current?.orbit(e.key === "ArrowLeft" ? -0.3 : 0.3);
            }
          }}
        />
        <div className={css.compass} aria-label="Północ układu mapy">
          <span ref={north}>N</span>
        </div>
        {ready && (
          <div className={css.camera}>
            <button
              type="button"
              aria-label="Przybliż dom"
              onClick={() => scene.current?.zoom(1.25)}
            >
              <Plus size={18} />
            </button>
            <button
              type="button"
              aria-label="Oddal widok"
              onClick={() => scene.current?.zoom(0.8)}
            >
              <Minus size={18} />
            </button>
          </div>
        )}
        <div role="status" className={css.message}>
          {status === "failed" ? (
            "Widok 3D wymaga WebGL. Zamknij okno i skorzystaj z mapy 2D."
          ) : status === "init" ? (
            "Przygotowuję model…"
          ) : moving ? (
            warning || "Przeciągnij dom w wybrane miejsce"
          ) : status === "loading" ? (
            "Pobieram zdjęcie lotnicze…"
          ) : status === "grid" ? (
            <>
              Brak zdjęcia GUGiK.{" "}
              <button
                type="button"
                onClick={() => {
                  setStatus("loading");
                  scene.current?.load();
                }}
              >
                Spróbuj ponownie
              </button>
            </>
          ) : null}
        </div>
        {ready && (
          <div className={css.credit}>
            {status === "map" ? "© GUGiK" : "Granice © GUGiK · siatka 5 m"}
          </div>
        )}

        {ready && (
          <div className={css.tools}>
            {moving ? (
              <>
                <button type="button" onClick={cancelMove}>
                  Anuluj
                </button>
                <button
                  type="button"
                  className={css.done}
                  onClick={() => edit(false)}
                >
                  <Check size={17} /> Gotowe
                </button>
              </>
            ) : (
              <>
                <button type="button" onClick={() => edit(true)}>
                  <Move size={17} />
                  Przesuń dom
                </button>
                <button
                  type="button"
                  onClick={() =>
                    update(quarter ?? [...rect.slice(2), ...rect.slice(0, 2)])
                  }
                >
                  <RotateCw size={17} /> Obróć o {quarter ? 90 : 180}°
                </button>

                <button
                  type="button"
                  aria-label="Przywróć"
                  title="Przywróć ustawienie"
                  onClick={() => {
                    update(initial);
                    scene.current?.position(initial);
                    scene.current?.frame();
                  }}
                >
                  <Undo2 size={17} />
                </button>
              </>
            )}
          </div>
        )}
        <div className={css.note}>Symulacja 3D</div>
      </div>
      <button
        type="button"
        ref={trigger}
        className={css.ask}
        onClick={() => {
          if (moving) edit(false);
          showAdvice(true);
        }}
      >
        Sprawdź z doradcą
      </button>
      <aside className={css.aside}>
        <button ref={back} className={css.back} onClick={returnToScene}>
          Wróć do widoku 3D <X size={18} />
        </button>
        <ParcelAdvice parcel={parcel} model={model} rect={rect} />
      </aside>
    </dialog>
  );
}
