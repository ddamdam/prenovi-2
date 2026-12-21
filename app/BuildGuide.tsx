import { Fragment } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowDown,
  ArrowUpRight,
  Plus,
  Check,
  Files,
  MessagesSquare,
  Scale,
  Star,
} from "lucide-react";
import { nav } from "./data";
import { guides } from "./guides";
import { Pic, Form } from "./ui";
import {
  Walkthrough,
  GuidePicker,
  Budget,
  PlotFit,
  PlotConsultation,
  Preparation,
} from "./GuideTools";
import css from "./BuildGuide.module.css";

const partners = [
  [
    "Gotowe Mieszkanie",
    "pod-klucz-1",
    "Cztery pakiety do porównania",
    "Invest, Classic, Style i Premium obejmują projekt, materiały i prace. Architekt pomaga dobrać wykończenie, a koordynator prowadzi realizację.",
    "https://gotowemieszkanie.pl/",
  ],
  [
    "Deer Design",
    "pod-klucz-3",
    "Programy i projekt indywidualny",
    "Możesz wybrać program z wizualizacjami, zakupem materiałów i nadzorem prac albo indywidualnie zaprojektować wnętrza z architektem.",
    "https://deerdesign.pl/",
  ],
  [
    "KODO",
    "pod-klucz-4",
    "Wnętrza na zamówienie",
    "Pracownia zaczyna od indywidualnego projektu. Ustalasz z zespołem materiały i zakres realizacji oraz zasady opieki serwisowej po odbiorze.",
    "https://www.kodo.pl/",
  ],
];
function Partners() {
  return (
    <section className={"wrap space " + css.partners} id="pracownie">
      <div className="eyebrow">Partnerzy Prenovi</div>
      <h2>Wybierz pracownię wnętrz</h2>
      <div>
        {partners.map(([name, image, subtitle, desc, url]) => (
          <article key={name}>
            <div className={css.picture}>
              <Pic
                id={image}
                alt={"Wnętrze · " + name}
                sizes="(max-width:760px) 90vw, 29vw"
              />
            </div>
            <h3>{name}</h3>
            <b>{subtitle}</b>
            <p>{desc}</p>
            <a href={url} target="_blank" rel="noopener noreferrer">
              Oferta pracowni <ArrowUpRight size={17} />
            </a>
          </article>
        ))}
      </div>
    </section>
  );
}

const comparisons: Record<string, [string, string[], string, string[]]> = {
  technologia: [
    "W fabryce",
    [
      "Przygotowanie formy i zbrojenia na podstawie rysunków",
      "Otwory pod okna i drzwi oraz kanały instalacyjne",
      "Betonowanie, dojrzewanie i kontrola wymiarów",
    ],
    "Na Twojej działce",
    [
      "Roboty ziemne i wykonanie płyty fundamentowej",
      "Montaż ścian i stropu oraz wykonanie dachu",
      "Instalacje, ścianki działowe, posadzki i elewacja",
    ],
  ],
  "pod-klucz": [
    "Prenovi",
    [
      "Projekt domu do adaptacji i budowa do stanu deweloperskiego",
      "Dach, elewacja, okna i drzwi zewnętrzne",
      "Instalacje oraz posadzki według standardu wybranego modelu",
    ],
    "Pracownia wnętrz",
    [
      "Projekt aranżacji i dobór materiałów",
      "Wykończenie podłóg, ścian i łazienek według uzgodnionego pakietu",
      "Wycena zabudów, wyposażenia i prac dodatkowych w osobnej umowie",
    ],
  ],
  finansowanie: [
    "Dane o inwestycji",
    [
      "Karta wybranego domu i zakres stanu deweloperskiego",
      "Lokalizacja działki i informacja o tym, czy masz już grunt",
      "Szacowany koszt zmian w projekcie oraz wykończenia",
    ],
    "Pytania do eksperta",
    [
      "Jakie dokumenty będą potrzebne do złożenia wniosku?",
      "Jak porównać całkowite koszty różnych ofert?",
      "Jak dopasować wypłaty do terminów płatności za budowę?",
    ],
  ],
  "zakup-dzialki": [
    "Dokumenty i otoczenie",
    [
      "Stan prawny nieruchomości i przebieg granic",
      "Miejscowy plan zagospodarowania przestrzennego lub warunki zabudowy",
      "Dostęp do drogi oraz możliwości podłączenia mediów",
    ],
    "Warunki na miejscu",
    [
      "Szerokość wjazdu i zakręty na trasie transportu",
      "Miejsce na rozładunek prefabrykatów i pracę dźwigu",
      "Ukształtowanie terenu, warunki gruntowe i położenie względem słońca",
    ],
  ],
};
const headings: Record<string, string> = {
  technologia: "Co powstaje na każdym z etapów?",
  finansowanie: "Przygotuj się do pierwszej rozmowy",
  "zakup-dzialki": "Co sprawdzić przed zakupem?",
  "pod-klucz": "Kto odpowiada za poszczególne prace?",
};
function Finamax() {
  const benefits = [
    {
      icon: MessagesSquare,
      title: "Spotkanie online lub na miejscu",
      copy: "Porozmawiaj o budżecie, nawet jeśli dopiero szukasz projektu domu.",
    },
    {
      icon: Scale,
      title: "Porównanie ofert banków",
      copy: "Ekspert zestawi koszty kredytów i wyjaśni, jak banki wypłacają środki na budowę.",
    },
    {
      icon: Files,
      title: "Pomoc z dokumentami",
      copy: "Wspólnie przygotujecie kosztorys i wnioski do wybranych banków.",
    },
  ];
  return (
    <section id="finamax" className={css.band}>
      <div className={"wrap space " + css.partner}>
        <div>
          <Image
            unoptimized
            src="/finamax-logo.png"
            alt="Finamax"
            width={212}
            height={46}
          />
          <h2>Eksperci kredytów hipotecznych</h2>
          <p>
            Klienci Prenovi mogą bezpłatnie skorzystać z pośrednictwa
            kredytowego Finamax.
          </p>
          <a className="btn dark" href="#kontakt">
            Umów rozmowę z ekspertem <ArrowUpRight size={18} />
          </a>
        </div>
        <a
          className={css.rating}
          href="https://www.google.com/maps/search/?api=1&query=Finamax+Sp.+z+o.o.+Prosta+32+Warszawa"
          target="_blank"
          rel="noopener noreferrer"
        >
          Ocena Finamax w Google
          <div>
            <strong>
              4,9<span> / 5</span>
            </strong>
            <div aria-hidden="true">
              {Array.from({ length: 5 }, (_, i) => (
                <Star fill="currentColor" strokeWidth={0} key={i} />
              ))}
            </div>
          </div>
          <span>
            Zobacz opinie w Google <ArrowUpRight size={16} />
          </span>
        </a>
        <div className={css.benefits}>
          {benefits.map(({ icon: Icon, title, copy }) => (
            <div className={css.benefit} key={title}>
              <Icon size={25} strokeWidth={1.6} aria-hidden />
              <div>
                <h3>{title}</h3>
                <p>{copy}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
function Scope({ slug }: { slug: string }) {
  const item = comparisons[slug];
  return (
    <section className={css.band}>
      <div className="wrap space">
        {slug === "etapy" ? (
          <Preparation />
        ) : (
          <>
            <h2>{headings[slug]}</h2>
            <div className={css.pair}>
              {([0, 2] as const).map((i) => (
                <div key={i}>
                  <h3>{item[i]}</h3>
                  <ul>
                    {(i === 0 ? item[1] : item[3]).map((s) => (
                      <li key={s}>
                        <Check size={19} />
                        {s}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
export function BuildGuide({ slug }: { slug: string }) {
  const guide = guides[slug],
    [link, caption, photo] = guide.related;
  const target =
    (
      {
        "pod-klucz": "pracownie",
        "zakup-dzialki": "mapa",
        finansowanie: "budzet",
      } as Record<string, string>
    )[slug] || "przebieg";
  const dialog = slug === "zakup-dzialki" ? "#pomoc" : "#kontakt";
  const walk = <Walkthrough guide={guide} />;
  return (
    <Fragment key={slug}>
      <div className={css.local}>
        <GuidePicker slug={slug} />
        <div className="wrap">
          {nav[1].links.map(([name, s]) => (
            <Link
              aria-current={slug === s ? "page" : undefined}
              key={s}
              href={"/" + s + "/"}
            >
              {name}
            </Link>
          ))}
        </div>
      </div>
      <section className={css.hero}>
        <Pic id={guide.image} priority sizes="100vw" alt={guide.alt} />
        <div className="wrap">
          <div className="eyebrow">Jak budujemy</div>
          <h1>{guide.title}</h1>
          <p>{guide.desc}</p>
          <div className={css.actions}>
            <a className="btn" href={"#" + target}>
              {guide.action}
              <ArrowDown size={18} />
            </a>
            <a href={dialog}>
              Porozmawiajmy <ArrowUpRight size={18} />
            </a>
          </div>
        </div>
      </section>
      {slug === "finansowanie" ? (
        <Budget />
      ) : slug === "zakup-dzialki" ? (
        <PlotFit />
      ) : slug === "pod-klucz" ? (
        <Partners />
      ) : (
        walk
      )}
      {slug === "finansowanie" ? <Finamax /> : <Scope slug={slug} />}
      {target !== "przebieg" && walk}
      {slug === "finansowanie" && <Scope slug={slug} />}
      <div className={"wrap " + css.more}>
        <div>
          <div className="eyebrow">Pytania i odpowiedzi</div>
          <h2>Warto wiedzieć</h2>
          {guide.faq.map(([q, a]) => (
            <details key={q}>
              <summary>
                {q}
                <Plus size={20} />
              </summary>
              <p>{a}</p>
            </details>
          ))}
        </div>
        <Link className={css.next} href={"/" + link + "/"}>
          <div className={css.picture}>
            <Pic id={photo} alt={caption} />
          </div>
          <h3>
            {caption}
            <ArrowUpRight size={24} />
          </h3>
        </Link>
      </div>
      {slug === "zakup-dzialki" ? (
        <PlotConsultation />
      ) : (
        <Form topic={guide.topic} invitation={guide.invitation} />
      )}
    </Fragment>
  );
}
