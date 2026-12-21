"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { ArrowUpRight, Minus, Plus } from "lucide-react";
import css from "./TechnologyBenefits.module.css";

const benefits = [
  {
    title: "Precyzja wykonania",
    text: "W Adamowicach produkujemy betonowe ściany z otworami na okna, drzwi i instalacje. Przed wysyłką na działkę porównujemy ich wymiary z projektem.",
    image: "etapy-0",
    alt: "Pracownik Prenovi sprawdza otwory w betonowych ścianach w fabryce",
    position: "72% center",
    link: "/technologia/",
    action: "Zajrzyj do fabryki",
  },
  {
    title: "Kontrola kosztów",
    text: "W umowie ustalamy cenę budowy od fundamentów po stan deweloperski. Jeśli chcesz dodać garaż lub klimatyzację, dostaniesz osobną wycenę.",
    image: "finansowanie-4",
    alt: "Omówienie dokumentów dotyczących budowy domu",
    position: "center",
    link: "/projekty/",
    action: "Porównaj ceny domów",
  },
  {
    title: "Ciepło w całym domu",
    text: "Pompa ciepła zasila wodne ogrzewanie podłogowe. Ciepło rozchodzi się po całej powierzchni podłogi, a przy oknach zostaje więcej miejsca na meble.",
    image: "home-4",
    alt: "Otwarta kuchnia i jadalnia z drewnianą podłogą",
    position: "center",
    link: "#dom-pokazowy",
    action: "Odwiedź dom pokazowy",
  },
  {
    title: "Cisza i prywatność",
    text: "Masywne ściany z betonu tłumią dźwięki. Jeśli domownicy mają różne pory snu, wybierz układ z sypialniami oddalonymi od salonu i kuchni.",
    image: "home-5",
    alt: "Mama z dzieckiem przy oknie",
    position: "65% center",
    link: "/porownanie/",
    action: "Porównaj projekty",
  },
];

export default function TechnologyBenefits() {
  const [active, setActive] = useState(0);
  return (
    <section id="technologia" aria-labelledby="tech-title" className={css.band}>
      <div className={`wrap space ${css.layout}`}>
        <div className={css.copy}>
          <div className="eyebrow">Technologia Prenovi</div>
          <h2 id="tech-title">Co daje prefabrykacja?</h2>
          {benefits.map((item, index) => {
            const open = active === index;
            return (
              <div key={item.image} className={css.item}>
                <h3>
                  <button
                    type="button"
                    aria-expanded={open}
                    aria-disabled={open}
                    aria-controls={`tech-panel-${index}`}
                    onClick={(event) => {
                      const button = event.currentTarget;
                      setActive(index);
                      // Closing a tall panel above the tap can hide the new heading.
                      requestAnimationFrame(() => {
                        const top = document.querySelector("header")?.getBoundingClientRect().bottom ?? 0;
                        if (button.getBoundingClientRect().top < top) {
                          button.scrollIntoView({ block: "start", behavior: "instant" });
                        }
                      });
                    }}
                  >
                    {item.title}
                    {open ? <Minus aria-hidden /> : <Plus aria-hidden />}
                  </button>
                </h3>
                <div id={`tech-panel-${index}`} hidden={!open}>
                  <p>{item.text}</p>
                  <Link href={item.link}>
                    {item.action} <ArrowUpRight size={17} aria-hidden />
                  </Link>
                  <div className={css.photo}>
                    <Image
                      fill
                      src={`/${item.image}.webp`}
                      alt={item.alt}
                      sizes={
                        item.image === "etapy-0"
                          ? "(max-width: 800px) 165vw, 1800px"
                          : "(max-width: 800px) 90vw, (max-width: 1600px) 46vw, 710px"
                      }
                      style={{ objectPosition: item.position }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
