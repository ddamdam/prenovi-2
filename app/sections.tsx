import Link from "next/link";
import { BlogSlider } from "./BlogSlider";
import BlogPost, { minutes } from "./BlogPost";
import journal from "./Journal.module.css";
import HouseLines from "./HouseLines";
import ParcelFinder from "./ParcelFinder";
import HomeHero from "./HomeHero";
import type { HeroId } from "./heroNames";
import {
  ArrowUpRight,
  SlidersHorizontal,
  ArrowDown,
  Images,
  CalendarDays,
  Factory,
  FileCheck2,
  Handshake,
  Phone,
  MapPin,
  MoveRight,
  GitCompareArrows,
} from "lucide-react";
import { configPath, houses, type House } from "./data";
import ProjectInfo from "./ProjectInfo";
import project from "./Project.module.css";
import {
  Listings,
  ConfigureShortcut,
  Button,
  Pic,
  Form,
  FAQ,
  Steps,
  Gallery,
} from "./ui";
import raw from "./content.json";
type Entry = {
  photographs?: { width: number; height: number; label: string }[];
  title: string;
  images: string[];
  date: string;
  body: string[];
};
export const content: Record<string, Entry> = raw;
const articles = Object.entries(content).filter(
  ([s]) => !s.includes("/") && !s.startsWith("polityka"),
);
const works = Object.entries(content).filter(([s]) =>
  s.startsWith("realizacja/"),
);
export function Benefits() {
  return (
    <div id="zalety" className="benefitBg">
      <div className="wrap benefits">
        {[
          [CalendarDays, "Nawet w 4 miesiące", "Od wejścia na gotową działkę"],
          [FileCheck2, "Stała cena", "Ustalona w umowie"],
          [Factory, "Własna fabryka", "Produkcja w Adamowicach"],
          [Handshake, "Pomoc w\u00a0formalnościach", "Wsparcie architekta i doradcy"],
        ].map(([Icon, t, p]) => (
          <div key={String(t)}>
            <Icon strokeWidth={1.4} />
            <div>
              <h3>{String(t)}</h3>
              <span>{String(p)}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
export function Catalog({ filter = "", home = false }) {
  return (
    <section className="wrap space" id="domy">
      <div className="titleRow">
        <div>
          {!home && <div className="eyebrow">Kolekcje Prenovi</div>}
          {home ? (
            <h2>Wybrane projekty</h2>
          ) : (
            <h1>{filter ? "Kolekcja " + filter : "Projekty i ceny"}</h1>
          )}
        </div>
        <div className="catalogActions">
          <Link className="sub" href="/zakup-dzialki/#mapa">
            <MapPin size={19} />
            Dopasuj do działki
          </Link>
          <Link className="sub" href="/porownanie/">
            <GitCompareArrows size={20} />
            Porównaj domy
          </Link>
        </div>
      </div>
      {!home && (
        <div className="tabs">
          {[
            ["", "projekty"],
            ["STARTER", "prenovi-starter"],
            ["MASTER", "prenovi-master"],
          ].map(([l, s]) => (
            <Link
              key={s}
              className={l === filter ? "selected" : ""}
              href={"/" + s + "/"}
            >
              {l || "Wszystkie"}
            </Link>
          ))}
        </div>
      )}
      <Listings filter={filter} home={home} />
      <div className="allHomes">
        {home && (
          <Button variant="dark" href="/projekty/">
            Zobacz wszystkie domy
          </Button>
        )}
        <Link className="btn configureDream" href="/konfigurator/">
          <svg
            width="21"
            height="21"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <path d="M2 7h20M2 17h20" />
            <circle cx="8" cy="7" r="3" />
            <circle cx="16" cy="17" r="3" />
          </svg>
          Skonfiguruj dom marzeń
        </Link>
      </div>
    </section>
  );
}
export function Journal({ blog = false, model = "", home = false }) {
  const items = blog
    ? articles
    : home
      ? [works[1], works[9], works[4]]
      : works.filter(([, v]) => !model || v.title === model);
  if (!items.length) return null;
  return (
    <section className={blog ? "wrap " + journal.index : "space wrap"}>
      {blog && (
        <BlogSlider
          items={["blog0-0", "blog29-0", "blog5-0"].map((image) => {
            const [slug, post] = articles.find(
              ([, p]) => p.images[0] === image,
            )!;
            return {
              href: "/" + slug + "/",
              date: post.date,
              minutes: minutes(post.body),
              title: post.title,
              image,
            };
          })}
        />
      )}
      {blog ? (
        <h2>Wszystkie artykuły</h2>
      ) : (
        <div className="titleRow">
          <div>
            <div className="eyebrow">Z placu budowy</div>
            {home || model ? (
              <h2>Realizacje {model || "Prenovi"}</h2>
            ) : (
              <h1>Realizacje</h1>
            )}
          </div>
          {(home || model) && (
            <Link className="sub" href="/realizacje/">
              Wszystkie realizacje <MoveRight />
            </Link>
          )}
        </div>
      )}
      <div className="grid gap-x-6 gap-y-12 md:grid-cols-2 lg:grid-cols-3">
        {items.map(([s, v]) => (
          <Link key={s} className="card" href={"/" + s + "/"}>
            <div className="photo">
              <Pic
                id={v.images[0]}
                sizes="(max-width:760px) 100vw, 35vw"
                alt={v.title}
              />
            </div>
            <div className="cardTitle compact">
              <h3>{v.title}</h3>
              <ArrowUpRight />
            </div>
            <p>
              {v.date}
              {blog && " · " + minutes(v.body) + " min czytania"}
            </p>
          </Link>
        ))}
      </div>
    </section>
  );
}
export function Story({ s }: { s: string }) {
  const entry = content[s],
    work = s.includes("/"),
    legal = s.startsWith("polityka"),
    h = houses.find((x) => x.name === entry.title);
  if (!work && !legal) return <BlogPost entry={entry} />;
  return (
    <>
      <article className={"wrap space story" + (work ? " workStory" : "")}>
        <Link
          className="sub"
          href={legal ? "/" : work ? "/realizacje/" : "/blog/"}
        >
          ← {legal ? "Strona główna" : work ? "Realizacje" : "Blog"}
        </Link>
        {work ? (
          <div className="workHeading">
            <div>
              <h1>{entry.title}</h1>
              <p>{entry.date}</p>
            </div>
            {h && <Button href={"/" + h.slug + "/"}>Zobacz projekt</Button>}
          </div>
        ) : (
          <>
            <h1>{entry.title}</h1>
            <p>{entry.date}</p>
          </>
        )}
        {work && (
          <Gallery
            pics={entry.images}
            name={entry.title}
            photographs={entry.photographs}
          />
        )}
        {entry.body.map((b, i) =>
          b.length < 85 && !/[.,!]$/.test(b) ? (
            <h3 key={i}>{b}</h3>
          ) : (
            <p key={i}>{b}</p>
          ),
        )}
        {legal ? (
          <a className="sub" href={"https://prenovi.pl/" + s + "/"}>
            Aktualny dokument na prenovi.pl ↗
          </a>
        ) : (
          <Button href={h ? "/" + h.slug + "/" : "/projekty/"}>
            {h ? "Zobacz projekt " + h.name : "Zobacz domy i ceny"}
          </Button>
        )}
      </article>
    </>
  );
}
export function Trust() {
  return (
    <section className="wrap space trust" id="dom-pokazowy">
      <div className="split">
        <div>
          <div className="eyebrow">Doświadczenie Novisa</div>
          <h2>Budujemy od ponad 25 lat</h2>
          <p>
            Prenovi to spółka córka Novisa. Łączymy doświadczenie z budownictwa
            tradycyjnego z produkcją prefabrykatów we własnej fabryce.
          </p>
          <dl className="numbers">
            {[
              ["25", "lat na rynku"],
              ["4400+", "oddanych lokali"],
              ["55+", "zrealizowanych inwestycji"],
              ["19 lat", "członkostwa w PZFD"],
            ].map(([n, l]) => (
              <div key={l}>
                <dt>{n}</dt>
                <dd>{l}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div className="showHome">
          <div className="photo">
            <Pic id="kontakt-1" alt="Salon w domu pokazowym MASTER 160" />
          </div>
          <div>
            <h3>Zobacz dom pokazowy MASTER 160</h3>
            <p>
              <MapPin size={17} /> ul. Inna 2, Warszawa Białołęka
            </p>
            <div className="buttons">
              <a className="btn" href="tel:+48795700707">
                <Phone size={18} /> Umów wizytę
              </a>
              <a
                className="sub"
                href="https://maps.app.goo.gl/A1C4sBi5i3AzLxhx7"
                target="_blank"
                rel="noopener"
              >
                Pokaż na mapie <ArrowUpRight size={18} />
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
export function Home({
  variant = "oryginal",
}: {
  variant?: HeroId | "preview";
}) {
  return (
    <>
      <HomeHero variant={variant} />
      <Benefits />
      <HouseLines />
      <Catalog home />
      <div className="mint">
        <Journal home />
      </div>
      <section className="feature">
        <Pic id="technologia-0" alt="Fabryka prefabrykatów" sizes="100vw" />
        <div className="wrap space">
          <div className="eyebrow">Technologia Prenovi</div>
          <h2>
            Z naszej fabryki
            <br />
            na Twoją działkę
          </h2>
          <p>
            Ściany i stropy powstają w Adamowicach. Na budowę trafiają gotowe
            elementy, sprawdzone jeszcze w fabryce.
          </p>
          <Button href="/technologia/">Poznaj technologię</Button>
        </div>
      </section>
      <Trust />
      <Steps />
      <div id="dzialka">
        <ParcelFinder />
      </div>
      <FAQ />
      <Form />
    </>
  );
}
export function Project({ h }: { h: House }) {
  return (
    <>
      <section className={project.hero} data-model={h.slug}>
        <div className={project.scenery}>
          <Pic
            id={h.pics[0]}
            alt={h.name + " – wizualizacja domu"}
            priority
            sizes="(max-width: 960px) 100vw, 68vw"
          />
        </div>
        <div className={"wrap " + project.inner}>
          <div className={project.copy}>
            <div className={project.meta}>
              {h.type}
              <span />
              {h.area} m²
              <span />
              {h.bedrooms} sypialnie
            </div>
            <h1>{h.name}</h1>
            <p>{h.description}</p>
            <div className={project.price}>{h.price} zł</div>
            <div className={project.links}>
              <Link
                className="btn"
                id="configure-project"
                href={"/" + configPath(h) + "/"}
              >
                <SlidersHorizontal size={18} /> Skonfiguruj dom
              </Link>
              <a href="#rzuty">
                {h.levels > 1 || h.variants.length
                  ? "Zobacz rzuty"
                  : "Zobacz rzut"}{" "}
                <ArrowDown size={18} />
              </a>
            </div>
          </div>
          <a className={project.gallery} href="#galeria">
            <Images size={18} />
            Galeria
          </a>
        </div>
      </section>
      <ConfigureShortcut href={"/" + configPath(h) + "/"} />
      <ProjectInfo house={h} />
      <section className={"wrap " + project.visuals} id="galeria">
        <div className={project.heading}>
          <h2>Galeria {h.name}</h2>
          <a href="#kontakt">
            Zapytaj o dom <ArrowUpRight size={18} />
          </a>
        </div>
        <Gallery pics={h.pics} name={h.name} projectGrid />
      </section>
      <Form plot project={h} />
      <Journal model={h.name} />
      <Form project={h} />
    </>
  );
}
export function Contact() {
  return (
    <>
      <section className="wrap space contact">
        <div className="eyebrow">Kontakt</div>
        <h1>Porozmawiajmy</h1>
        <div className="buttons">
          <a className="btn" href="tel:+48795700707">
            <Phone size={18} />
            795 700 707
          </a>
          <Button href="#kontakt" variant="outline">
            Napisz do nas
          </Button>
        </div>
        <div className="grid gap-8 md:grid-cols-3">
          <div>
            <h3>Doradcy</h3>
            <p>Mazowieckie i łódzkie</p>Mateusz Rostek
            <a href="tel:+48690920340">+48 690 920 340</a>Agnieszka Grodź
            <a href="tel:+48570382249">+48 570 382 249</a>
          </div>
          <div>
            <h3>Dom pokazowy</h3>
            <p>MASTER 160 w Warszawie</p>
            <a href="https://maps.app.goo.gl/A1C4sBi5i3AzLxhx7">
              <MapPin size={17} />
              ul. Inna 2, Warszawa
            </a>
            <a href="tel:+48795700707">+48 795 700 707</a>
          </div>
          <div>
            <h3>Biuro we Wrocławiu</h3>
            <p>ul. Marszałka Józefa Piłsudskiego 69</p>
            <a href="tel:+48570382249">+48 570 382 249</a>
            <a href="mailto:sprzedaz@prenovi.pl">sprzedaz@prenovi.pl</a>
          </div>
        </div>
      </section>
      <Form />
      <FAQ />
    </>
  );
}
