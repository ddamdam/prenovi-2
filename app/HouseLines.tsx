"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { houses } from "./data";
import styles from "./HouseLines.module.css";

const lines = [
  {
    name: "STARTER",
    model: "prenovi-87",
    title: "Trzy sypialnie na jednym poziomie",
    text: "Wybierz jeden z dwóch domów parterowych z otwartą strefą dzienną i wyjściem do ogrodu.",
  },
  {
    name: "MASTER",
    model: "prenovi-166",
    title: "Więcej miejsca dla rodziny",
    text: "Wybierz dom parterowy lub piętrowy z dużymi przeszkleniami i trzema albo czterema sypialniami.",
  },
].map((line) => {
  const projects = houses.filter((h) => h.name.startsWith(line.name));
  const areas = projects
    .map((h) => Math.round(Number(h.area.replace(",", "."))))
    .sort((a, b) => a - b);
  return {
    ...line,
    count: projects.length,
    price: projects[0].price,
    area: areas.length <= 2 ? areas.join(" i ") : areas[0] + "–" + areas.at(-1),
    href: "/prenovi-" + line.name.toLowerCase() + "/",
    projects: [...projects].sort(
      (a, b) => Number(b.slug === line.model) - Number(a.slug === line.model),
    ),
  };
});

function Slideshow({
  projects,
  active,
}: {
  projects: typeof houses;
  active: boolean;
}) {
  const frame = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [locked, setLocked] = useState(false);

  const [index, setIndex] = useState(0);
  const [previous, setPrevious] = useState<number | null>(null);
  const [target, setTarget] = useState<number | null>(null);
  const current = projects[index];
  const running = active && visible && !reducedMotion && !locked;
  useEffect(() => {
    const node = frame.current!;
    let inView = false;
    const update = () => setVisible(inView && !document.hidden);
    const observer = new IntersectionObserver(
      ([entry]) => {
        inView = entry.isIntersecting;
        update();
      },
      { threshold: 0.2 },
    );
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    function preference() {
      setReducedMotion(motion.matches);
    }
    preference();
    observer.observe(node);
    document.addEventListener("visibilitychange", update);
    motion.addEventListener("change", preference);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", update);
      motion.removeEventListener("change", preference);
    };
  }, []);
  useEffect(() => {
    if (!running || target !== null) return;
    const timer = window.setTimeout(
      () => setTarget((index + 1) % projects.length),
      5500,
    );
    return () => window.clearTimeout(timer);
  }, [running, index, projects.length, target]);
  useEffect(() => {
    if (!running || target === null) return;
    const img = frame.current?.querySelector<HTMLImageElement>(
      'img[data-slide="' + target + '"]',
    );
    if (!img) return;
    let cancelled = false;
    img
      .decode()
      .then(() => {
        if (cancelled) return;
        setPrevious(index);
        setIndex(target);
        setTarget(null);
      })
      .catch(() => {
        if (!cancelled) setTarget(null);
      });
    return () => {
      cancelled = true;
    };
  }, [running, index, target]);
  return (
    <>
      <div ref={frame} className={styles.image}>
        {projects.map((p, i) =>
          i === index || i === previous || i === target ? (
            <Image
              key={p.slug}
              data-slide={i}
              data-shown={i === index}
              aria-hidden={i !== index}
              src={"/" + p.pics[0] + ".webp"}
              alt={i === index ? "Wizualizacja domu " + p.name : ""}
              fill
              quality={88}
              loading={i === target ? "eager" : "lazy"}
              sizes="(max-width:760px) 100vw, (max-width:1600px) 70vw, 1150px"
            />
          ) : null,
        )}
      </div>
      <Link
        className={styles.model}
        href={"/" + current.slug + "/"}
        aria-label={"Zobacz projekt " + current.name}
        onFocus={() => {
          setLocked(true);
          setTarget(null);
        }}
        onBlur={() => setLocked(false)}
        onPointerEnter={(e) => {
          if (e.pointerType === "mouse") {
            setLocked(true);
            setTarget(null);
          }
        }}
        onPointerLeave={(e) => {
          if (!e.currentTarget.matches(":focus-visible")) setLocked(false);
        }}
      >
        {current.name} <ArrowUpRight size={16} />
      </Link>
    </>
  );
}

export default function HouseLines() {
  const [active, select] = useState(0);
  const [animate, setAnimate] = useState(false);
  const tabs = useRef<HTMLDivElement>(null);
  function change(index: number, keyboard = false) {
    setAnimate(!keyboard);
    select(index);
    if (keyboard)
      tabs.current
        ?.querySelectorAll("button")
        [index].focus({ preventScroll: true });
  }
  return (
    <section className={"wrap " + styles.lines} aria-labelledby="linie-domow">
      <h2 id="linie-domow">Odkryj linie domów</h2>
      <div className={styles.frame} data-animate={animate}>
        <div
          ref={tabs}
          className={styles.tabs}
          role="tablist"
          aria-label="Linie domów"
        >
          {lines.map(({ name, count }, i) => (
            <button
              type="button"
              key={name}
              role="tab"
              id={"line-" + name}
              aria-controls={"panel-" + name}
              aria-selected={i === active}
              tabIndex={i === active ? 0 : -1}
              onClick={(e) => change(i, e.detail === 0)}
              onKeyDown={(e) => {
                const target: Record<string, number> = {
                  ArrowRight: (i + 1) % lines.length,
                  ArrowLeft: (i + lines.length - 1) % lines.length,
                  Home: 0,
                  End: lines.length - 1,
                };
                if (Object.hasOwn(target, e.key)) {
                  e.preventDefault();
                  change(target[e.key], true);
                }
              }}
            >
              {name} <span>{count}</span>
            </button>
          ))}
        </div>
        {lines.map(({ name, title, text, area, price, projects, href }, i) => (
          <div
            key={name}
            id={"panel-" + name}
            role="tabpanel"
            aria-labelledby={"line-" + name}
            aria-hidden={i !== active}
            inert={i !== active}
            className={styles.panel}
          >
            <Slideshow projects={projects} active={i === active} />
            <div className={styles.content}>
              <h3>{title}</h3>
              <p>{text}</p>
              <div className={styles.details}>
                <span>{area} m²</span>
                <strong>od {price} zł brutto</strong>
              </div>
              <Link className="btn" href={href}>
                Poznaj linię {name} <ArrowUpRight size={18} />
              </Link>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
