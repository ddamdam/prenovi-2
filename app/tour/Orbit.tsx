"use client";
import { useEffect, useState, useRef } from "react";
import { ChevronLeft, ChevronRight, Play, Pause, DoorOpen } from "lucide-react";
import css from "../EngineCompare.module.css";
import type { Finish } from "../starterScene";
import { finishPixels } from "./finishPixels";

const count = 120;
const wrap = (n: number) => ((n % count) + count) % count;
export default function Orbit({
  enter,
  paused,
  finish,
  lastFrame,
  control,
}: {
  enter: () => void;
  paused?: boolean;
  finish: Finish;
  lastFrame: React.RefObject<number>;
  control?: React.RefObject<((frame: number) => void) | null>;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [index, setIndex] = useState(() => lastFrame.current);
  useEffect(() => {
    lastFrame.current = index;
  }, [index, lastFrame]);
  const [play, setPlay] = useState(false);
  useEffect(() => {
    if (!control) return;
    control.current = (i) => {
      setPlay(false);
      setIndex(i);
    };
    return () => {
      control.current = null;
    };
  }, [control, setIndex]);
  const drag = useRef<{ x: number; i: number } | null>(null);
  const [failed, setFailed] = useState(false);
  const [retry, setRetry] = useState(0);
  const draw = useRef<(i: number, f: Finish, spinning: boolean) => void>(
    () => {},
  );
  useEffect(() => {
    const el = ref.current!,
      ctx = el.getContext("2d")!;
    const buffer = document.createElement("canvas");
    buffer.width = 1440;
    buffer.height = 900;
    const source = buffer.getContext("2d", { willReadFrequently: true })!;
    const preview = document.createElement("canvas");
    preview.width = 480;
    preview.height = 300;
    const small = preview.getContext("2d", { willReadFrequently: true })!;
    let img = buffer;
    let disposed = false,
      ready = false,
      version = 0;
    const present = () => {
      if (disposed || !ready) return;
      const ratio = el.clientWidth / Math.max(1, el.clientHeight);
      // Extend the sky and foreground on tall screens, preserving the house's proportions.
      const tall = ratio < 1.22;
      const h = tall ? Math.round(1120 / Math.max(0.5, ratio)) : 900;
      if (el.height !== h) el.height = h;
      if (!tall) {
        ctx.drawImage(img, 0, 0, el.width, h);
        return;
      }
      const extra = (h - 900) / 2,
        margin = 128,
        edge = (img.height * margin) / 900;
      ctx.drawImage(img, 0, 0, img.width, edge, 0, 0, 1440, extra + margin + 1);
      ctx.drawImage(
        img,
        0,
        img.height - edge,
        img.width,
        edge,
        0,
        h - extra - margin - 1,
        1440,
        extra + margin + 1,
      );
      ctx.drawImage(
        img,
        0,
        edge,
        img.width,
        img.height - 2 * edge,
        0,
        margin + extra,
        1440,
        900 - 2 * margin,
      );
    };

    const observer = new ResizeObserver(present);
    observer.observe(el);
    // Keep only nearby decoded photographs and ID masks in memory.
    const cache = new Map<string, Promise<HTMLImageElement>>();
    const root = "/master-120/turn/";
    function fetchFrame(file: string) {
      const existing = cache.get(file);
      if (existing) {
        cache.delete(file);
        cache.set(file, existing);
        return existing;
      }
      const image = new Image();
      // Frames and material masks must use the same roof profile revision.
      image.src = root + file + "?v=terrace-2";
      const task = image
        .decode()
        .then(() => image)
        .catch((error) => {
          cache.delete(file);
          throw error;
        });
      cache.set(file, task);
      if (cache.size > 6) cache.delete(cache.keys().next().value!);
      return task;
    }
    function pair(i: number, f: Finish) {
      const noDeck = f.deck === "none" && (i < 78 || i > 104);
      return Promise.all([
        fetchFrame((noDeck ? "garden" : "") + i + ".webp"),
        fetchFrame("m" + i + ".png"),
      ]);
    }
    // Interleaved previews cover all directions before the intermediate
    // angles arrive. Keep their masks lossless so swatches work during a drag.
    const sheets = new Map<number, HTMLImageElement[]>();
    let variant = "",
      generation = 0,
      pending = 0,
      settle = 0;
    let lastFinish: Finish | undefined;
    let refresh = () => {};
    async function loadSheets(kind: string, start: number) {
      variant = kind;
      sheets.clear();
      const request = ++generation;
      for (const delta of [0, 5, 2, 7, 4, 9, 1, 6, 3, 8]) {
        if (disposed || generation !== request) return;
        const group = (start + delta) % 10;
        try {
          const images = await Promise.all(
            [kind, "mask"].map(async (part) => {
              const image = new Image();
              image.fetchPriority = "low";
              image.src = root + "spin-" + part + "-" + group + ".webp?v=2";
              await image.decode();
              return image;
            }),
          );
          if (disposed || generation !== request) return;
          sheets.set(group, images);
          refresh();
        } catch {
          // A missing preview never prevents the original frame from loading.
        }
      }
    }
    function paint(
      context: CanvasRenderingContext2D,
      images: HTMLImageElement[],
      x: number,
      y: number,
      f: Finish,
      frame: number,
    ) {
      const { width, height } = context.canvas;
      const read = (image: HTMLImageElement) => {
        context.drawImage(image, x, y, width, height, 0, 0, width, height);
        return context.getImageData(0, 0, width, height);
      };
      const ids = read(images[1]),
        pixels = read(images[0]);
      finishPixels(pixels, ids, f);
      context.putImageData(pixels, 0, 0);
      img = context.canvas;
      ready = true;
      present();
      el.dataset.frame = String(frame);
      el.dataset.quality = context === source ? "full" : "motion";
    }
    draw.current = (i, f, spinning) => {
      const ticket = ++version;
      const kind = f.deck === "none" ? "garden" : "deck";
      const moving = ready && lastFinish === f;
      lastFinish = f;
      el.setAttribute("aria-busy", "true");
      cancelAnimationFrame(pending);
      window.clearTimeout(settle);
      refresh = () => {};
      const current = () => !disposed && ticket === version;
      async function full() {
        try {
          const images = await pair(i, f);
          if (!current()) return;
          refresh = () => {};
          paint(source, images, 0, 0, f, i);
          setFailed(false);
        } catch {
          if (current()) {
            setFailed(true);
            setPlay(false);
          }
        } finally {
          if (current()) el.removeAttribute("aria-busy");
        }
      }
      pending = requestAnimationFrame(() => {
        if (variant !== kind) void loadSheets(kind, i);
        if (!moving) return void full();
        // Never paint a late frame over a newer target, or step backwards
        // just because a coarse preview sheet finished decoding.
        refresh = () => {
          if (!current()) return;
          const previous = Number(el.dataset.frame);
          const distance = Math.min(wrap(i - previous), wrap(previous - i));
          for (const d of [0, 1, -1, 2, -2, 3, -3, 4, -4, 5]) {
            if (Math.abs(d) >= distance) break;
            const frame = wrap(i + d),
              images = sheets.get(frame % 10);
            if (!images) continue;
            const slot = Math.floor(frame / 10);
            paint(
              small,
              images,
              (slot % 4) * preview.width,
              Math.floor(slot / 4) * preview.height,
              f,
              frame,
            );
            break;
          }
          if (spinning && sheets.size) el.removeAttribute("aria-busy");
        };
        refresh();
        if (spinning && sheets.size) return;
        // Only fetch and process the full 1440px pair once movement stops.
        settle = window.setTimeout(full, 110);
      });
    };
    return () => {
      disposed = true;
      observer.disconnect();
      cancelAnimationFrame(pending);
      window.clearTimeout(settle);
      sheets.clear();
      cache.clear();
    };
  }, [retry]);
  useEffect(() => {
    if (!paused) draw.current(index, finish, play);
  }, [index, finish, paused, retry, play]);
  useEffect(() => {
    if (!play || paused) return;
    const t = setInterval(() => {
      if (!ref.current?.hasAttribute("aria-busy")) setIndex((i) => wrap(i + 1));
    }, 66);
    return () => clearInterval(t);
  }, [play, paused, setIndex]);
  function arrow(n: number) {
    setPlay(false);
    setIndex((i) => wrap(i + n));
  }
  return (
    <div className={css.native}>
      <div className={css.stage}>
        <canvas
          ref={ref}
          width={1440}
          height={900}
          tabIndex={0}
          role="slider"
          aria-label="Obrót MASTER 120"
          aria-valuemin={0}
          aria-valuemax={357}
          aria-valuenow={index * 3}
          aria-valuetext={index * 3 + "°"}
          onKeyDown={(e) => {
            if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
              e.preventDefault();
              arrow(e.key === "ArrowLeft" ? -1 : 1);
            }
          }}
          onPointerDown={(e) => {
            if (!e.isPrimary) return;
            setPlay(false);
            e.currentTarget.setPointerCapture(e.pointerId);
            drag.current = { x: e.clientX, i: index };
          }}
          onPointerMove={(e) => {
            const d = drag.current;
            if (d && e.currentTarget.hasPointerCapture(e.pointerId))
              setIndex(
                wrap(
                  d.i +
                    Math.round(
                      (d.x - e.clientX) /
                        Math.min(9, e.currentTarget.clientWidth / 65),
                    ),
                ),
              );
          }}
          onLostPointerCapture={() => (drag.current = null)}
        />
        {failed && (
          <button
            type="button"
            className={css.retryFrame}
            onClick={() => setRetry((n) => n + 1)}
          >
            Wczytaj ponownie widok 360°
          </button>
        )}
      </div>
      <div className={css.orbitActions}>
        <div className={css.spin}>
          <button onClick={() => arrow(-1)} aria-label="Obróć w lewo">
            <ChevronLeft size={20} />
          </button>
          <output>{index * 3}°</output>
          <button onClick={() => arrow(1)} aria-label="Obróć w prawo">
            <ChevronRight size={20} />
          </button>
          <button
            onClick={() => setPlay(!play)}
            aria-label={play ? "Zatrzymaj obrót" : "Uruchom obrót"}
          >
            {play ? <Pause size={18} /> : <Play size={18} />}
          </button>
        </div>
        <button type="button" className={css.enter} onClick={enter}>
          <DoorOpen size={19} />
          <span>Wejdź do środka</span>
        </button>
      </div>
    </div>
  );
}
