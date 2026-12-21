"use client";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { Images, X, ChevronLeft, ChevronRight } from "lucide-react";
import styles from "./ProjectGallery.module.css";
import type { House } from "./data";
export default function ProjectGallery({ house }: { house: House }) {
  const modal = useRef<HTMLDialogElement>(null),
    start = useRef<number | null>(null),
    strip = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0),
    [visible, setVisible] = useState(false);
  const pictures = house.pics;
  const image = pictures[index];
  function next(step: number) {
    setIndex((i) => (i + step + pictures.length) % pictures.length);
  }
  useEffect(() => {
    if (!visible) return;
    const row = strip.current,
      thumb = row?.children[index] as HTMLElement | undefined;
    if (row && thumb)
      row.scrollLeft =
        thumb.offsetLeft - (row.clientWidth - thumb.clientWidth) / 2;
  }, [index, visible]);
  return (
    <>
      <button
        className={styles.trigger}
        aria-haspopup="dialog"
        onClick={() => {
          setVisible(true);
          modal.current?.showModal();
        }}
      >
        <Images size={18} />
        <span>Galeria</span>
        <b>{pictures.length}</b>
      </button>
      <dialog
        className={styles.modal}
        ref={modal}
        aria-label={"Galeria " + house.name}
        onClose={() => setVisible(false)}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
            e.preventDefault();
            next(e.key === "ArrowRight" ? 1 : -1);
          }
        }}
      >
        {visible && (
          <>
            <div className={styles.top}>
              <div>
                <strong>{house.name}</strong>
                <span>Wizualizacje projektu</span>
              </div>
              <button
                aria-label="Zamknij galerię"
                onClick={() => modal.current?.close()}
              >
                <X />
              </button>
            </div>
            <div
              className={styles.main}
              onTouchStart={(e) => {
                start.current =
                  e.touches.length === 1 ? e.touches[0].clientX : null;
              }}
              onTouchEnd={(e) => {
                if (start.current === null) return;
                const d = start.current - e.changedTouches[0].clientX;
                if (Math.abs(d) > 45) next(Math.sign(d));
                start.current = null;
              }}
            >
              <Image
                key={image}
                src={"/" + image + ".webp"}
                alt={house.name + " · wizualizacja " + (index + 1)}
                fill
                quality={88}
                sizes="95vw"
                loading="eager"
              />
              <button aria-label="Poprzednie zdjęcie" onClick={() => next(-1)}>
                <ChevronLeft />
              </button>
              <button aria-label="Następne zdjęcie" onClick={() => next(1)}>
                <ChevronRight />
              </button>
            </div>
            <div aria-live="polite" className={styles.caption}>
              <span>Wizualizacja projektu</span>
              <b>
                {index + 1} / {pictures.length}
              </b>
            </div>
            <div className={styles.strip} ref={strip}>
              {pictures.map((id, i) => (
                <button
                  key={id}
                  aria-current={index === i}
                  onClick={() => setIndex(i)}
                  aria-label={"Wizualizacja " + (i + 1)}
                >
                  <Image src={"/" + id + ".webp"} fill sizes="100px" alt="" />
                </button>
              ))}
            </div>
          </>
        )}
      </dialog>
    </>
  );
}
