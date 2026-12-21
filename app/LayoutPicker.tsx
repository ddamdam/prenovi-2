import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { ArrowRight, Check, Maximize2, X } from "lucide-react";
import type { House } from "./data";
import css from "./LayoutPicker.module.css";

export function LayoutOptions({
  variants,
  active,
  onChange,
}: {
  variants: string[];
  active: number;
  onChange: (index: number) => void;
}) {
  return (
    <div role="group" aria-label="Układ pomieszczeń" className={css.variants}>
      {variants.map((variant, i) => (
        <button
          type="button"
          key={variant}
          aria-pressed={i === active}
          onClick={() => onChange(i)}
        >
          <span>{i === active && <Check size={15} />}</span>
          {variant}
        </button>
      ))}
    </div>
  );
}

export default function LayoutPicker({
  house,
  value,
  close,
  choose,
}: {
  house: House;
  value: string;
  close: () => void;
  choose: (value: string) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const zoom = useRef<HTMLDialogElement>(null);
  const [active, setActive] = useState(
    Math.max(0, house.variants.indexOf(value)),
  );
  const [magnified, setMagnified] = useState(0);
  useEffect(() => {
    dialog.current?.showModal();
  }, []);
  const start = active * house.levels;
  const floors = house.plans
    .slice(start, start + house.levels)
    .map(([id], index) => ({
      src: "/" + house.slug + "-" + id + ".webp",
      name: index ? "Piętro" : "Parter",
    }));
  return (
    <dialog
      className={css.picker}
      ref={dialog}
      onClose={(event) => {
        if (event.target === event.currentTarget) close();
      }}
      aria-labelledby="layout-title"
    >
      <div className={css.head}>
        <div>
          <span>{house.name}</span>
          <h2 id="layout-title">Wybierz układ domu</h2>
        </div>
        <button
          type="button"
          aria-label="Zamknij wybór układu"
          onClick={() => dialog.current?.close()}
        >
          <X size={21} />
        </button>
      </div>
      <div className={css.main}>
        <LayoutOptions
          variants={house.variants}
          active={active}
          onChange={setActive}
        />
        <div className={css.plans}>
          {floors.map(({ src, name }, i) => (
            <button
              type="button"
              key={name}
              aria-label={"Powiększ rzut · " + name}
              onClick={() => {
                setMagnified(i);
                zoom.current?.showModal();
              }}
            >
              <span>
                {name}
                <Maximize2 size={16} />
              </span>
              <Image
                unoptimized
                key={src}
                width={760}
                height={540}
                src={src}
                alt={name + " · " + house.variants[active]}
              />
            </button>
          ))}
        </div>
      </div>
      <div className={css.footer}>
        <button
          type="button"
          onClick={() => {
            choose(house.variants[active]);
            dialog.current?.close();
          }}
        >
          Wybierz układ <ArrowRight size={18} />
        </button>
      </div>
      <dialog ref={zoom} className={css.large} aria-label="Powiększony rzut">
        <button
          type="button"
          aria-label="Zamknij rzut"
          onClick={() => zoom.current?.close()}
        >
          <X size={22} />
        </button>
        <Image
          unoptimized
          width={1400}
          height={980}
          src={floors[magnified].src}
          alt={floors[magnified].name}
        />
      </dialog>
    </dialog>
  );
}
