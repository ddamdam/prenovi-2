import { useEffect, useRef } from "react";
import { Rotate3D, Check, X } from "lucide-react";
import Image from "next/image";

import type { analyze, Parcel } from "./plotGeometry";
import { usePlot } from "./PlotSelection";

import css from "./ParcelFinder.module.css";

export default function PlotResults({
  parcel,
  result,
  close,
  show3D,
}: {
  parcel: Parcel;
  result: ReturnType<typeof analyze>;
  close: () => void;
  show3D: (model: string) => void;
}) {
  const { selection } = usePlot();
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    dialog.current?.showModal();
  }, []);
  return (
    <dialog
      ref={dialog}
      className={css.results}
      aria-labelledby="matches-heading"
      onClose={close}
      onClick={(e) => {
        if (e.target === e.currentTarget) dialog.current?.close();
      }}
    >
      <div className={css.resultHead}>
        <div>
          <h3 id="matches-heading">Wybierz dom do podglądu 3D</h3>
          <span>
            {parcel.town} · działka {parcel.no} · ok.{" "}
            {result.metres.toLocaleString("pl-PL")} m²
          </span>
        </div>
        <button
          aria-label="Zamknij wyniki"
          onClick={() => dialog.current?.close()}
        >
          <X size={21} />
        </button>
      </div>
      <div className={css.cards}>
        {result.matches.map(({ model }) => {
          const active = selection?.model === model.name;

          return (
            <article
              className={css.card}
              key={model.slug}
              data-model={model.slug}
              data-active={active}
            >
              <button
                type="button"
                className={css.pickHouse}
                aria-current={active}
                aria-haspopup="dialog"
                aria-label={"Wybierz " + model.name}
                onClick={() => show3D(model.name)}
              >
                <span className={css.cover}>
                  <Image
                    src={"/" + model.pics[0] + ".webp"}
                    alt=""
                    fill
                    sizes="(max-width:650px) 130px, (max-width:970px) 45vw, 380px"
                  />
                  <span>
                    {active ? <Check size={17} /> : <Rotate3D size={17} />}
                  </span>
                </span>
                <span className={css.cardText}>
                  <span className={css.cardTitle}>
                    <b>{model.name}</b>
                    <strong>{model.price} zł</strong>
                  </span>
                  <span>
                    {model.type} ·{" "}
                    {Math.round(Number(model.area.replace(",", ".")))} m²
                  </span>
                </span>
              </button>
            </article>
          );
        })}
      </div>
    </dialog>
  );
}
