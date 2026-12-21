"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowLeft,
  Footprints,
  X,
  Box,
  Scan,
  Image as Photo,
} from "lucide-react";
import Orbit from "./tour/Orbit";
import type { Finish } from "./starterScene";
import Walk from "./tour/Walk";
import { roomHashes } from "./tour/plan";

import css from "./EngineCompare.module.css";

const modes = [
  { label: "2D", icon: Photo, hash: "#2d" },
  { label: "Dom 360°", icon: Box, hash: "#360" },
  { label: "Rzut 3D", icon: Scan, hash: "#wnetrze" },
  { label: "Spacer 3D", icon: Footprints, hash: "#spacer" },
] as const;
type Mode = (typeof modes)[number]["hash"];
type Interior = "#wnetrze" | "#spacer";

function PresentationBar({
  slug,
  close,
  fallback,
  active,
  choose,
}: {
  slug: string;
  close?: () => void;
  fallback: boolean;
  active: Mode;
  choose: (mode: Mode) => void;
}) {
  return (
    <header className={css.presentationBar}>
      <Link href="/" className={css.brand} aria-label="Prenovi — strona główna">
        <Image src="/logo.svg" width={142} height={24} alt="Prenovi" />
      </Link>
      <div className={css.tabs} role="group" aria-label="Tryb prezentacji">
        {modes
          .slice(0, slug === "master-120" ? 4 : 2)
          .map(({ label, icon, hash }) => {
            const photos = fallback && hash === "#360";
            const Icon = photos ? Photo : icon;
            const title = photos ? "Zdjęcia" : label;
            return (
              <button
                type="button"
                aria-label={title}
                aria-pressed={active === hash}
                key={hash}
                onClick={() => choose(hash)}
              >
                <Icon size={16} aria-hidden />
                {title}
              </button>
            );
          })}
      </div>
      <div className={css.exits}>
        <Link href={"/" + slug + "/"}>
          <ArrowLeft size={17} aria-hidden />
          Wróć do projektu
        </Link>
        {close && (
          <button
            type="button"
            aria-label="Zamknij prezentację"
            onClick={close}
          >
            <X size={19} />
          </button>
        )}
      </div>
    </header>
  );
}

function interiorHash() {
  const hash = location.hash;
  return roomHashes.includes(hash) || hash === "#spacer"
    ? "#spacer"
    : hash === "#wnetrze"
      ? "#wnetrze"
      : null;
}

export function usePresentation({
  slug,
  fallback,
  inline,
  onBack,
  configure,
  finish,
  control,
}: {
  slug: string;
  fallback: boolean;
  inline: boolean;
  onBack: () => void;
  configure: () => void;
  finish: Finish;
  control: React.RefObject<((frame: number) => void) | null>;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const switcher = useRef<HTMLDivElement>(null);
  const [inside, setInside] = useState<Interior | null>(null);
  const frame = useRef(14);
  const exterior = inline ? "#360" : "#2d";
  function select(mode: Mode) {
    if (mode === "#2d" || mode === "#360") {
      if (mode === "#360") configure();
      else onBack();
      dialog.current?.close();
      return;
    }
    // The plan canvas retains its initial callback throughout a tour.
    if (mode === interiorHash()) return;
    history.replaceState(
      history.state,
      "",
      location.pathname + location.search + mode,
    );
    setInside(mode);
  }
  useEffect(() => {
    if (slug !== "master-120") return;
    const sync = () => {
      const mode = interiorHash();
      setInside(mode);
      if (!mode) dialog.current?.close();
    };
    sync();
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, [slug]);
  useEffect(() => {
    if (!inside) return;
    const modal = dialog.current!;
    if (!modal.open) modal.showModal();
    modal
      .querySelector<HTMLButtonElement>('[aria-pressed="true"]')
      ?.focus({ preventScroll: true });
  }, [inside]);
  return {
    orbit: slug === "master-120" && inline && (
      <Orbit
        enter={() => select("#spacer")}
        control={control}
        paused={!!inside}
        finish={finish}
        lastFrame={frame}
      />
    ),
    header: (
      <>
        <div ref={switcher} className={css.barSlot} hidden={!!inside}>
          <PresentationBar
            slug={slug}
            fallback={fallback}
            active={exterior}
            choose={select}
          />
        </div>
        {slug === "master-120" && (
          <dialog
            ref={dialog}
            className={css.dialog}
            data-tour={inside === "#spacer"}
            data-plan={inside === "#wnetrze"}
            aria-label="MASTER 120"
            onClose={() => {
              setInside(null);
              requestAnimationFrame(() => {
                if (!dialog.current?.open)
                  switcher.current
                    ?.querySelector<HTMLButtonElement>('[aria-pressed="true"]')
                    ?.focus({ preventScroll: true });
              });
              if (interiorHash())
                history.replaceState(
                  history.state,
                  "",
                  location.pathname + location.search + (inline ? "#360" : ""),
                );
            }}
          >
            {inside && (
              <PresentationBar
                slug={slug}
                fallback={false}
                active={inside}
                choose={select}
                close={() => dialog.current?.close()}
              />
            )}
            {inside && (
              <Walk
                overview={inside === "#wnetrze"}
                walk={() => select("#spacer")}
              />
            )}
          </dialog>
        )}
      </>
    ),
  };
}
