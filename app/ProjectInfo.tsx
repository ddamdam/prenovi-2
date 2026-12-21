import {
  ArrowUpRight,
  Bath,
  BedDouble,
  Blocks,
  ChevronDown,
  Download,
  House,
  Layers,
  Maximize,
  Scan,
  LandPlot,
  BriefcaseBusiness,
  LayoutGrid,
  type LucideIcon,
} from "lucide-react";
import { faq, type House as HouseData } from "./data";
import styles from "./ProjectInfo.module.css";
import Plans from "./Plans";

type Fact = [LucideIcon, string, string];

export default function ProjectInfo({ house: h }: { house: HouseData }) {
  const highlights: Fact[] = [
    [Maximize, "Pow. pomieszczeń", h.area + " m²"],
    [Layers, "Kondygnacje", String(h.levels)],
    [BedDouble, "Sypialnie", h.bedrooms],
    [Bath, "Łazienki", h.bath],
    [LandPlot, "Minimalna działka", h.plot + " m"],
  ];
  const offices = h.floors.filter((f) =>
    f.some((r) => /gabinet/i.test(r)),
  ).length;
  const details: Fact[] = [
    [Scan, "Pow. zabudowy", h.foot + " m²"],
    [House, "Dach", h.roof],
    [Blocks, "Konstrukcja", "Prefabrykat betonowy"],
    [
      BriefcaseBusiness,
      "Gabinet",
      !offices
        ? "Nie"
        : offices < h.variants.length
          ? "Zależnie od układu"
          : "Tak",
    ],
  ];
  if (h.usable) details.push([Maximize, "Pow. użytkowa", h.usable + " m²"]);
  if (h.variants.length)
    details.push([LayoutGrid, "Warianty układu", String(h.variants.length)]);
  return (
    <section
      id="informacje"
      className={styles.info}
      aria-labelledby="info-title"
    >
      <Plans
        h={h}
        overview={
          <div>
            <div className={styles.head}>
              <h2 id="info-title">Informacje o domu</h2>
            </div>
            <dl className={styles.facts}>
              {highlights.map(([Icon, name, value]) => (
                <div key={name}>
                  <dt>
                    <Icon size={23} strokeWidth={1.65} aria-hidden />
                    {name}
                  </dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
            <a className={styles.check} href="#dzialka">
              Sprawdź działkę <ArrowUpRight size={16} />
            </a>
          </div>
        }
      >
        <div className={styles.copy}>
          <details open>
            <summary>
              Parametry techniczne <ChevronDown aria-hidden />
            </summary>
            <dl className={styles.specs}>
              {details.map(([Icon, name, value]) => (
                <div key={name}>
                  <dt>
                    <Icon size={18} aria-hidden />
                    {name}
                  </dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
          </details>
          <details>
            <summary>
              Co zawiera cena? <ChevronDown aria-hidden />
            </summary>
            <div className={styles.price} id="zakres">
              <h3>{h.price} zł brutto · stan deweloperski</h3>
              <p>{faq[1][1]}</p>
              <p>
                Pomagamy też w przygotowaniu dokumentów. Wykończenie pod klucz
                to osobna usługa.
              </p>
              <a href={"/" + h.slug + "-1.pdf"} download>
                Standard wykonania · PDF <Download size={17} />
              </a>
            </div>
          </details>
          <details>
            <summary>
              Dokumenty do pobrania <ChevronDown aria-hidden />
            </summary>
            <div className={styles.files}>
              {["Karta techniczna", "Standard wykonania"].map((name, i) => (
                <a key={name} href={"/" + h.slug + "-" + i + ".pdf"} download>
                  {name} · PDF <Download size={18} />
                </a>
              ))}
            </div>
          </details>
        </div>
      </Plans>
    </section>
  );
}
