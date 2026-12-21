"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { houses, nav } from "./data";
import type { Guide } from "./guides";
import { Pic } from "./ui";
import css from "./BuildGuide.module.css";
import ParcelAdvice from "./ParcelAdvice";
import advice from "./ParcelAdvice.module.css";
import ParcelFinder from "./ParcelFinder";
import { usePlot } from "./PlotSelection";

export function GuidePicker({ slug }: { slug: string }) {
  const router = useRouter();
  return (
    <select
      className={css.picker}
      aria-label="Jak budujemy"
      value={slug}
      onChange={(e) => router.push("/" + e.target.value + "/")}
    >
      {nav[1].links.map(([name, path]) => (
        <option key={path} value={path}>
          {name}
        </option>
      ))}
    </select>
  );
}

export function Walkthrough({ guide }: { guide: Guide }) {
  const [active, show] = useState(0);
  const [title, meta, body, image, alt] = guide.chapters[active];
  return (
    <section className={"wrap space " + css.walk} id="przebieg">
      <div className="eyebrow">{guide.eyebrow}</div>
      <h2>{guide.heading}</h2>
      <div className={css.track} role="group" aria-label="Wybór etapu">
        {guide.chapters.map(([name, time], i) => (
          <button
            key={name}
            onClick={() => show(i)}
            aria-pressed={i === active}
          >
            <span>0{i + 1}</span>
            <b>{name}</b>
            <small>{time}</small>
          </button>
        ))}
      </div>
      <div className={css.feature}>
        <div className={css.picture}>
          <Pic id={image} alt={alt} />
        </div>
        <div className={css.detail}>
          <div aria-live="polite">
            <span>{meta}</span>
            <h3>{title}</h3>
            <p>{body}</p>
          </div>
          <div className={css.arrows}>
            <button
              aria-label="Poprzedni etap"
              onClick={() => show((active + 3) % 4)}
            >
              <ChevronLeft size={21} />
            </button>
            <button
              aria-label="Następny etap"
              onClick={() => show((active + 1) % 4)}
            >
              <ChevronRight size={21} />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

const tasks = [
  "Ogrodzenie i oznakowanie terenu",
  "Prąd i woda do prac budowlanych",
  "Dojazd dla transportu i dźwigu",
  "Miejsce na rozładunek elementów",
  "Kontenery na odpady budowlane",
];
export function Preparation() {
  const [done, setDone] = useState<string[]>([]);
  return (
    <div className={css.pair}>
      <div>
        <div className="eyebrow">Przed przekazaniem terenu</div>
        <h2>Co zostało do przygotowania?</h2>
        <p>
          Zaznacz, co masz już na działce. Jeśli potrzebujesz pomocy przy
          pozostałych pracach, zapytaj nas o ich wycenę.
        </p>
        <div className={css.counter} aria-live="polite">
          Gotowe {done.length} z {tasks.length}
        </div>
        <progress
          aria-label="Przygotowanie działki"
          value={done.length}
          max={tasks.length}
        />
      </div>
      <div>
        {tasks.map((item) => (
          <label key={item} className={css.check}>
            <input
              type="checkbox"
              checked={done.includes(item)}
              onChange={() =>
                setDone((items) =>
                  items.includes(item)
                    ? items.filter((t) => t !== item)
                    : [...items, item],
                )
              }
            />
            {item}
          </label>
        ))}
        <Link
          className="sub"
          href="/jak-przygotowac-dzialke-do-budowy-domu-prefabrykowanego/"
        >
          Przeczytaj poradnik <ArrowUpRight size={19} />
        </Link>
      </div>
    </div>
  );
}

const number = (s: string) => Number(s.replaceAll(" ", "").replace(",", "."));
const zl = (value: number) => Math.round(value).toLocaleString("pl-PL") + " zł";
function Amount({
  label,
  value,
  update,
  unit = "zł",
}: {
  label: string;
  value: string;
  update: (s: string) => void;
  unit?: string;
}) {
  return (
    <label>
      {label}
      <span className={css.unit}>
        <input
          type="text"
          inputMode={unit === "m" ? "decimal" : "numeric"}
          value={value}
          placeholder={unit === "m" ? "Wpisz wymiar" : "0"}
          onChange={(e) => {
            const v = e.target.value.replace(/\s/g, "").replace(".", ",");
            if ((unit === "m" ? /^\d{0,4}(,\d{0,2})?$/ : /^\d{0,9}$/).test(v))
              update(v);
          }}
        />
        <span>{unit}</span>
      </span>
    </label>
  );
}
export function Budget() {
  const [idx, choose] = useState(0);
  const [amounts, set] = useState(["", "", ""]);
  const home = houses[idx];
  const cost = number(home.price) + number(amounts[0]) + number(amounts[1]);
  const diff = cost - number(amounts[2]);
  return (
    <section className={"wrap space " + css.tools} id="budzet">
      <div className="eyebrow">Planer wydatków</div>
      <h2>Ile potrzebujesz na budowę?</h2>
      <div className={css.pair}>
        <div className={css.inputs}>
          <label>
            Projekt domu
            <select
              value={idx}
              onChange={(e) => choose(Number(e.target.value))}
            >
              {houses.map((h, i) => (
                <option key={h.slug} value={i}>
                  {h.name} · {h.price} zł
                </option>
              ))}
            </select>
          </label>
          {[
            "Zakup i przygotowanie działki",
            "Wykończenie i pozostałe wydatki",
            "Twoje środki na inwestycję",
          ].map((label, i) => (
            <Amount
              key={label}
              label={label}
              value={amounts[i]}
              update={(v) => set(amounts.map((a, j) => (j === i ? v : a)))}
            />
          ))}
          <small>
            Wpisz własne szacunki w pełnych złotych. Puste pola liczymy jako
            zero. Te kwoty pozostają w przeglądarce.
          </small>
        </div>
        <div className={css.result}>
          <div className={css.picture}>
            <Pic key={home.slug} id={home.pics[0]} alt={home.name} />
          </div>
          <div>
            <Link href={"/" + home.slug + "/"}>
              {home.name} · {home.area} m² <ArrowUpRight size={17} />
            </Link>
            <div aria-live="polite">
              <p>
                Planowane wydatki <b>{zl(cost)}</b>
              </p>
              <span>{diff >= 0 ? "Do sfinansowania" : "Pozostałe środki"}</span>
              <strong>{zl(Math.abs(diff))}</strong>
            </div>
          </div>
        </div>
      </div>
      <p className={css.fine}>
        Cena bazowa brutto dotyczy stanu deweloperskiego. Wynik pokazuje różnicę
        między wydatkami a Twoimi środkami. Nie uwzględnia kosztów kredytu ani
        oceny zdolności kredytowej.
      </p>
    </section>
  );
}
export function PlotFit() {
  const { selection } = usePlot();
  const [width, w] = useState(""),
    [depth, d] = useState("");
  const valid = number(width) > 0 && number(depth) > 0;
  const fits = houses.filter((h) => {
    const [a, b] = h.plot.split(" × ").map(number);
    return a <= number(width) && b <= number(depth);
  });
  return (
    <>
      <ParcelFinder guide />
      {!selection && (
        <section className={"wrap space " + css.tools} id="wymiary">
          <div className={css.pair}>
            <div>
              <div className="eyebrow">Pierwsze sprawdzenie</div>
              <h2>Które domy pasują wymiarami?</h2>
              <p>
                Podaj szerokość działki od strony wjazdu i jej głębokość.
                Porównamy je z minimalnymi wymiarami z kart projektów.
              </p>
            </div>
            <div className={css.inputs}>
              <div className={css.two}>
                <Amount label="Szerokość" value={width} update={w} unit="m" />
                <Amount label="Głębokość" value={depth} update={d} unit="m" />
              </div>
              <div className={css.examples}>
                Przykłady{" "}
                {["15 × 20", "20 × 25", "25 × 30"].map((v) => (
                  <button
                    key={v}
                    onClick={() => {
                      const [x, y] = v.split(" × ");
                      w(x);
                      d(y);
                    }}
                  >
                    {v} m
                  </button>
                ))}
              </div>
              <small>
                Porównujemy projekt w podanej orientacji. Kształt gruntu,
                warunki zabudowy, wjazd i możliwość obrócenia domu wymagają
                osobnego sprawdzenia.
              </small>
            </div>
          </div>
          <div className={css.matches} aria-live="polite">
            {valid && (
              <>
                <h3>
                  {fits.length
                    ? fits.length === 1
                      ? "Pasuje 1 projekt"
                      : fits.length < 5
                        ? "Pasują " + fits.length + " projekty"
                        : "Pasuje " + fits.length + " projektów"
                    : "Żaden projekt nie mieści się w tej orientacji"}
                </h3>
                {fits.map((h) => (
                  <Link key={h.slug} href={"/" + h.slug + "/"}>
                    <div className={css.picture}>
                      <Pic id={h.pics[0]} sizes="110px" />
                    </div>
                    <span>
                      {h.name}
                      <small>Min. {h.plot} m</small>
                    </span>
                    <b>{h.price} zł</b>
                    <ArrowUpRight size={20} />
                  </Link>
                ))}
              </>
            )}
          </div>
          <Link className="sub" href="#pomoc">
            Poproś o weryfikację działki <ArrowRight size={18} />
          </Link>
        </section>
      )}
    </>
  );
}
export function PlotConsultation() {
  const { selection, save } = usePlot();
  const model = houses.find((h) => h.name === selection?.model);
  return (
    <section className={"wrap " + advice.consult} id="pomoc">
      <div className={advice.picture}>
        <Pic id={model?.pics[0] ?? houses[0].pics[0]} alt={model?.name ?? ""} />
      </div>
      <ParcelAdvice
        key={selection?.parcel.id ?? "search"}
        parcel={selection?.parcel}
        model={model}
        rect={selection?.rect}
        guide
        onClear={() => save(null)}
      />
    </section>
  );
}
