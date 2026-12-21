import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowLeft, Check, X } from "lucide-react";
import { houses, configPath, type House } from "./data";
import { Scene, type Choice } from "./HousePreview";
import { previewRatio } from "./elevations";
import css from "./HousePicker.module.css";

export type RecentHouse = {
  house: House;
  choice: Choice;
  layout: string;
};
const types = ["Parterowe", "Piętrowe"].map((name, i) => ({
  name,
  models: houses.filter((h) => h.levels === i + 1),
}));

export default function HousePicker({
  recent,
  current,
  close,
}: {
  recent?: RecentHouse;
  current?: House;
  close: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const [list, showList] = useState(!recent);
  const [group, showGroup] = useState((current?.levels ?? 1) - 1);
  useEffect(() => {
    dialog.current?.showModal();
  }, []);
  useEffect(() => {
    title.current?.focus({ preventScroll: true });
  }, [list]);
  return (
    <dialog
      ref={dialog}
      className={css.picker}
      data-list={list}
      aria-labelledby="pick-house"
      onClose={close}
      onClick={(e) => {
        if (e.target === e.currentTarget) dialog.current?.close();
      }}
    >
      <div className={css.content}>
        <div className={css.heading}>
          {list && recent && (
            <button
              aria-label="Wróć do ostatniego domu"
              onClick={() => showList(false)}
            >
              <ArrowLeft size={20} />
            </button>
          )}
          <h2 tabIndex={-1} ref={title} id="pick-house">
            {list ? "Wybierz dom do konfiguracji" : "Ostatnia konfiguracja"}
          </h2>
          <button
            aria-label="Zamknij wybór domu"
            onClick={() => dialog.current?.close()}
          >
            <X size={21} />
          </button>
        </div>
        {!list && recent ? (
          <div className={css.resume}>
            <div
              className={css.scene}
              style={{ aspectRatio: previewRatio(recent.house.slug) }}
            >
              <Scene
                house={recent.house}
                choice={recent.choice}
                shot="front"
                hasAngle={false}
                full
                cover
                onlyActive
                entrance={false}
              />
            </div>
            <h3>{recent.house.name}</h3>
            <p>
              {recent.house.type} · {recent.house.area} m² ·{" "}
              {recent.layout || recent.house.bedrooms + " sypialnie"}
            </p>
            <Link replace href={"/" + configPath(recent.house) + "/?wznow=1"}>
              Wróć do konfiguracji <ArrowRight size={19} />
            </Link>
            <button type="button" onClick={() => showList(true)}>
              Wybierz inny dom
            </button>
          </div>
        ) : (
          <>
            <div
              role="group"
              aria-label="Liczba kondygnacji"
              className={css.tabs}
            >
              {types.map(({ name }, i) => (
                <button
                  key={name}
                  onClick={() => showGroup(i)}
                  aria-pressed={group === i}
                >
                  {name}
                </button>
              ))}
            </div>
            <div className={css.grid}>
              {types.map(({ name, models }, i) => (
                <section
                  key={name}
                  aria-label={name}
                  data-visible={group === i}
                >
                  <h3>
                    {name}
                    <span>{models.length}</span>
                  </h3>
                  <div className={css.models}>
                    {models.map((h) => {
                      const selected = h.slug === current?.slug;
                      return (
                        <Link
                          key={h.slug}
                          href={"/" + configPath(h) + "/"}
                          prefetch={false}
                          replace={!current}
                          aria-current={selected || undefined}
                          onClick={(e) => {
                            if (selected) {
                              e.preventDefault();
                              dialog.current?.close();
                            }
                          }}
                        >
                          <Image
                            src={"/" + h.pics[0] + ".webp"}
                            alt=""
                            width={240}
                            height={150}
                            loading="eager"
                          />
                          <span>
                            <strong>{h.name}</strong>
                            <small>
                              {h.area} m² · {h.bedrooms} sypialnie
                            </small>
                          </span>
                          <b>{h.price} zł</b>
                          {selected ? (
                            <Check size={18} />
                          ) : (
                            <ArrowRight size={17} />
                          )}
                        </Link>
                      );
                    })}
                  </div>
                </section>
              ))}
            </div>
          </>
        )}
      </div>
    </dialog>
  );
}
