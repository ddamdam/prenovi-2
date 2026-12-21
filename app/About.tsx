import Link from "next/link";
import { ArrowUpRight, Phone } from "lucide-react";
import { Journal } from "./sections";
import { Button, Form, Pic } from "./ui";
import styles from "./About.module.css";

export const aboutDescription =
  "Poznaj Prenovi, producenta domów z prefabrykatów betonowych. Zajrzyj do zakładu w Adamowicach i umów wizytę w domu pokazowym w Warszawie.";

const responsibilities = [
  [
    "Wybór domu i działki",
    "Z doradcą sprawdzisz, czy wybrany model pasuje do wymiarów działki. Jeśli dopiero szukasz gruntu, możemy pomóc Ci w jego wyborze.",
    "Sprawdź działkę",
    "/zakup-dzialki/#mapa",
  ],
  [
    "Projekt i budowa",
    "Pomagamy w formalnościach, przygotowujemy dokumentację i prowadzimy budowę do stanu deweloperskiego. Przed produkcją omawiamy z Tobą zmiany w projekcie.",
    "Poznaj etapy budowy",
    "/etapy/",
  ],
  [
    "Wykończenie pod klucz",
    "Możesz też powierzyć nam projekt i wykończenie wnętrz. Warto omówić układ kuchni już na etapie projektu domu, gdy ustalamy miejsca na instalacje.",
    "Zobacz opcje wykończenia",
    "/pod-klucz/",
  ],
];

export default function About() {
  return (
    <>
      <section className={`wrap space ${styles.intro}`}>
        <div>
          <div className="eyebrow">O Prenovi</div>
          <h1>Kto buduje Twój dom?</h1>
          <p>
            W Prenovi projektujemy i budujemy domy z prefabrykatów betonowych.
            Ściany i stropy produkujemy we własnym zakładzie w Adamowicach, a
            nasza ekipa montuje je na Twojej działce.
          </p>
          <div className="buttons">
            <Button href="#dom-pokazowy">Odwiedź dom pokazowy</Button>
            <Link className="sub" href="#kontakt">
              Porozmawiajmy <ArrowUpRight size={17} />
            </Link>
          </div>
        </div>
        <div className={`photo ${styles.house}`}>
          <Pic
            id="work1-1"
            alt="Dom Prenovi z wysokim przeszkleniem w ścianie szczytowej"
            priority
          />
        </div>
      </section>
      <section className={styles.proof} aria-labelledby="novisa-facts">
        <div className="wrap">
          <h2 id="novisa-facts">Nasze DNA</h2>
          <p>
            Wywodzimy się z Novisa Development. Doświadczenie zdobyte przy
            budowie domów i mieszkań wykorzystujemy dziś w projektowaniu i
            produkcji prefabrykatów. Tak wygląda dorobek Novisa Development w
            liczbach.
          </p>
          <dl>
            {[
              ["25+", "lat doświadczenia"],
              ["4 400+", "oddanych lokali"],
              ["55+", "zrealizowanych inwestycji"],
              ["19 lat", "członkostwa w PZFD"],
            ].map(([value, label]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>
      <section className="mint">
        <div className={`wrap space ${styles.factory}`}>
          <div className={styles.photos}>
            <figure>
              <div className="photo">
                <Pic
                  id="blog13-0"
                  alt="Betonowa ściana z otworami okiennymi w hali produkcyjnej"
                />
              </div>
              <figcaption>Kontrola ściany w Adamowicach</figcaption>
            </figure>
            <figure>
              <div className="photo">
                <Pic
                  id="etapy-3"
                  alt="Montaż ścian na działce widziany z góry"
                  sizes="(max-width: 760px) 42vw, 23vw"
                />
              </div>
              <figcaption>Montaż na działce</figcaption>
            </figure>
          </div>
          <div>
            <div className="eyebrow">Adamowice pod Mszczonowem</div>
            <h2>Jak powstaje ściana Twojego domu?</h2>
            <p>
              Zaczynamy od rysunku. Projektant zaznacza na nim każde okno, drzwi
              i przejście dla instalacji. Na tej podstawie zespół w hali
              przygotowuje formę i układa zbrojenie.
            </p>
            <p>
              Zanim ściana wyjedzie z fabryki, sprawdzamy jej wymiary,
              powierzchnię betonu i rozmieszczenie otworów. Na działce dźwig
              ustawia gotowy element na płycie fundamentowej.
            </p>
            <Button href="/technologia/" variant="dark">
              Zajrzyj do fabryki
            </Button>
          </div>
        </div>
      </section>
      <section className={`wrap space ${styles.scope}`}>
        <div>
          <div className="eyebrow">Współpraca z Prenovi</div>
          <h2>Co możesz nam powierzyć?</h2>
          <p>
            Budujemy w województwach mazowieckim, pomorskim i dolnośląskim.
            Podaj miejscowość, a sprawdzimy, czy obsługujemy Twoją lokalizację.
          </p>
        </div>
        <div>
          {responsibilities.map(([title, copy, label, href]) => (
            <div key={title} className={styles.row}>
              <h3>{title}</h3>
              <p>{copy}</p>
              <Link href={href} className="sub">
                {label} <ArrowUpRight size={17} />
              </Link>
            </div>
          ))}
        </div>
      </section>
      <section className={`wrap ${styles.visit}`} id="dom-pokazowy">
        <div className="photo">
          <Pic
            id="kontakt-1"
            alt="Salon i jadalnia w domu pokazowym MASTER 160"
          />
        </div>
        <div>
          <div className="eyebrow">Warszawa · Białołęka</div>
          <h2>Zobacz MASTER 160 na żywo</h2>
          <p>
            Sprawdź, ile miejsca zostaje wokół stołu, jak doświetlony jest salon
            i co widać z okien. Na spotkanie możesz zabrać plan działki i omówić
            go z doradcą.
          </p>
          <div className="buttons">
            <a className="btn" href="tel:+48795700707">
              <Phone size={17} /> Umów wizytę
            </a>
            <a
              className="sub"
              href="https://maps.app.goo.gl/A1C4sBi5i3AzLxhx7"
              target="_blank"
              rel="noopener"
            >
              ul. Inna 2, Warszawa <ArrowUpRight size={17} />
            </a>
          </div>
        </div>
      </section>
      <Journal home />
      <Form invitation="Porozmawiajmy o Twojej budowie" />
    </>
  );
}
