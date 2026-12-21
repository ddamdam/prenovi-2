"use client";
import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  ArrowLeft,
  Check,
  ChevronDown,
  Search,
  SlidersHorizontal,
  DoorOpen,
  TreePine,
  LandPlot,
} from "lucide-react";
import { Hero } from "./ui";
import { houses } from "./data";
import { heroIds, heroNames, type HeroId } from "./heroNames";
import {
  budgets,
  bedrooms,
  types,
  matchingHomes,
  projectLink,
} from "./catalogFilters";
import css from "./HomeHero.module.css";

const starter = houses.find((h) => h.slug === "prenovi-87")!;
const views = [
  ["large-1", "Dom od strony tarasu"],
  ["prenovi-87-1", "Wejście do domu"],
  ["prenovi-87-0", "Ogród i elewacja boczna"],
];
function Photo({
  id,
  alt,
  sizes = "100vw",
}: {
  id: string;
  alt: string;
  sizes?: string;
}) {
  return (
    <Image
      fill
      src={"/" + id + ".webp"}
      alt={alt}
      sizes={sizes}
      quality={88}
      loading="eager"
      fetchPriority="high"
    />
  );
}

function PriceHero() {
  const [view, setView] = useState(0);
  return (
    <section className={css.price}>
      <div className={css.intro}>
        <div className={css.kicker}>
          <span /> Domy z prefabrykatów betonowych
        </div>
        <h1>
          Dom parterowy
          <br />
          <em>od {starter.price} zł</em>
        </h1>
        <p>
          Na Twojej działce zbudujemy dom z trzema sypialniami. Cena brutto
          obejmuje stan deweloperski, od fundamentów po instalacje.
        </p>
        <div className={css.links}>
          <Link className={css.cta} href="/projekty/">
            Zobacz domy i ceny <ArrowUpRight />
          </Link>
          <a className={css.textLink} href={"/" + starter.slug + "/#zakres"}>
            Co zawiera cena?
          </a>
        </div>
      </div>
      <div className={css.feature}>
        <Photo
          id={views[view][0]}
          alt={starter.name + " · " + views[view][1]}
          sizes="(max-width: 860px) 100vw, 55vw"
        />
        <div className={css.caption}>
          <Link href={"/" + starter.slug + "/"}>
            <span>
              STARTER 87 <ArrowUpRight size={17} />
            </span>
            <small>87 m² · 3 sypialnie</small>
          </Link>
          <div className={css.arrows}>
            <button
              aria-label="Poprzednie ujęcie"
              onClick={() => setView((view + views.length - 1) % views.length)}
            >
              <ArrowLeft />
            </button>
            <button
              aria-label="Następne ujęcie"
              onClick={() => setView((view + 1) % views.length)}
            >
              <ArrowRight />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

function GardenHero() {
  const [inside, setInside] = useState(false);
  return (
    <section className={css.garden}>
      <Photo
        id={inside ? "home-6" : "master-120-0"}
        alt={
          inside
            ? "Przykładowa aranżacja kuchni i jadalni"
            : "Dom parterowy MASTER 120 z tarasem"
        }
      />
      <div className={css.poem}>
        <div className={css.kicker}>Domy parterowe Prenovi</div>
        <h1>
          Z salonu prosto
          <br />
          <em>do ogrodu.</em>
        </h1>
        <p>
          Trzy lub cztery sypialnie, otwarta kuchnia i taras.
          <br /> Wszystko na jednym poziomie.
        </p>
        <Link href={projectLink("Parterowy")} className={css.cta}>
          Poznaj domy parterowe <ArrowUpRight />
        </Link>
      </div>
      <div className={css.perspective} role="group" aria-label="Perspektywa">
        <button aria-pressed={!inside} onClick={() => setInside(false)}>
          <TreePine size={17} />
          Ogród
        </button>
        <button aria-pressed={inside} onClick={() => setInside(true)}>
          <DoorOpen size={17} />
          Wnętrze
        </button>
      </div>
    </section>
  );
}

function FinderHero() {
  const [budget, limit] = useState(""),
    [type, kind] = useState(""),
    [beds, rooms] = useState("");
  const count = matchingHomes(type, budget, beds).length;
  return (
    <section className={css.finder}>
      <div className={css.searchTop}>
        <h1>
          Znajdź dom
          <br />w swoim budżecie.
        </h1>
        <p>
          Porównaj {houses.length} projektów domów prefabrykowanych. <br />
          Podajemy ceny brutto za stan deweloperski.
        </p>
      </div>
      <div className={css.horizon}>
        <Photo
          id="prenovi-130-0"
          alt="Wizualizacja parterowego domu MASTER 130"
        />
        <Link href="/prenovi-130/" className={css.credit}>
          MASTER 130 <ArrowUpRight size={16} />
        </Link>
      </div>
      <div className={css.search} role="search" aria-label="Znajdź dom">
        <label>
          Budżet brutto
          <select value={budget} onChange={(e) => limit(e.target.value)}>
            <option value="">Bez limitu</option>
            {budgets.map((b) => (
              <option key={b} value={b}>
                Do {Number(b) / 1000} 000 zł
              </option>
            ))}
          </select>
          <ChevronDown />
        </label>
        <label>
          Typ domu
          <select value={type} onChange={(e) => kind(e.target.value)}>
            <option value="">Dowolny</option>
            {types.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
          <ChevronDown />
        </label>
        <label>
          Sypialnie
          <select value={beds} onChange={(e) => rooms(e.target.value)}>
            <option value="">Dowolna liczba</option>
            {bedrooms.map((b) => (
              <option key={b} value={b}>
                {b} sypialnie
              </option>
            ))}
          </select>
          <ChevronDown />
        </label>
        <div aria-live="polite">
          {count ? (
            <Link href={projectLink(type, budget, beds)} className={css.cta}>
              <Search />
              Zobacz {count}{" "}
              {count === 1 ? "dom" : count <= 4 ? "domy" : "domów"}
            </Link>
          ) : (
            <button
              className={css.clear}
              onClick={() => {
                limit("");
                kind("");
                rooms("");
              }}
            >
              Brak domów · Wyczyść filtry
            </button>
          )}
        </div>
      </div>
    </section>
  );
}

const materials = ["Tynk", "Dąb", "Klinkier"];
function StudioHero() {
  const [finish, choose] = useState(1);
  return (
    <section className={css.studio}>
      <div className={css.scene}>
        <Photo
          id={"cinema/87/studio/front-" + finish + "-0"}
          alt={"STARTER 87 · " + materials[finish]}
          sizes="(max-width: 850px) 100vw, 62vw"
        />
        <div className={css.legend}>
          STARTER 87 <span>87 m²</span>
        </div>
      </div>
      <div className={css.workshop}>
        <div className={css.kicker}>
          <SlidersHorizontal size={17} />
          Konfigurator domu
        </div>
        <h1>
          Jak będzie <br />
          wyglądał
          <br />
          Twój dom?
        </h1>
        <p>
          Wybierz wykończenie wejścia. W konfiguratorze dopasujesz też dach,
          okna i taras.
        </p>
        <div
          role="group"
          className={css.samples}
          aria-label="Wykończenie wejścia"
        >
          {materials.map((m, i) => (
            <button
              key={m}
              onClick={() => choose(i)}
              aria-pressed={finish === i}
            >
              <span>{finish === i && <Check size={17} />}</span>
              {m}
            </button>
          ))}
        </div>
        <Link className={css.cta} href={"/konfigurator/?wejscie=" + finish}>
          Konfiguruj dalej <ArrowRight />
        </Link>
      </div>
    </section>
  );
}

function TypesHero() {
  return (
    <section className={css.duo}>
      <div className={css.question}>
        <h1>Parter czy piętro?</h1>
        <Link href="/zakup-dzialki/#mapa">
          <LandPlot size={19} /> Dopasuj dom do działki{" "}
          <ArrowUpRight size={17} />
        </Link>
      </div>
      <div className={css.pair}>
        {types.map((type, i) => {
          const list = matchingHomes(type, "", "");
          const name = i ? "Piętrowe" : "Parterowe";
          return (
            <Link
              key={type}
              href={projectLink(type)}
              className={css.collection}
            >
              <Photo
                id={i ? "large-2" : "prenovi-87-0"}
                alt={i ? "MASTER 113" : "STARTER 87"}
                sizes="(max-width: 700px) 100vw, 50vw"
              />
              <div className={css.family}>
                <div className={css.kicker}>
                  {list.length} {list.length === 5 ? "projektów" : "projekty"}
                </div>
                <h2>{name}</h2>
                <p>Od {list[0].price} zł brutto</p>
              </div>
              <span>
                <ArrowUpRight />
              </span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}

const components = {
  "1": PriceHero,
  "2": GardenHero,
  "3": FinderHero,
  "4": StudioHero,
  "5": TypesHero,
  oryginal: Hero,
};
export default function HomeHero({ variant }: { variant: HeroId | "preview" }) {
  const [selected, select] = useState<HeroId>("1");
  const Current = components[variant === "preview" ? selected : variant];
  return (
    <>
      {variant === "preview" && (
        <div className={css.preview}>
          <div role="group" aria-label="Wybierz wersję hero">
            {heroIds.map((id) => (
              <button
                key={id}
                onClick={() => select(id)}
                aria-pressed={selected === id}
              >
                {id === "oryginal" ? "" : id + " · "}
                {heroNames[id]}
              </button>
            ))}
          </div>
          <Link href={"/hero/" + selected + "/"}>
            Otwórz wersję <ArrowUpRight size={16} />
          </Link>
        </div>
      )}
      <Current />
    </>
  );
}
