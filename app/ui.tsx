"use client";
import {
  useEffect,
  useId,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import { motion, useReducedMotion } from "motion/react";
import Image from "next/image";
import dynamic from "next/dynamic";
import { usePlot } from "./PlotSelection";
import lead from "./LeadForm.module.css";
import {
  budgets,
  types,
  bedrooms,
  matchingHomes,
  projectLink,
} from "./catalogFilters";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  SlidersHorizontal,
  GitCompareArrows,
  Factory,
  Images,
  BookOpen,
  MessagesSquare,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Flame,
  MapPin,
  LandPlot,
  Menu,
  X,
  Phone,
  Mail,
  Maximize2,
  Plus,
  Check,
  ArrowDown,
} from "lucide-react";
import {
  specs,
  featured,
  houses,
  lowestPrice,
  priceInZloty,
  nav,
  steps,
  faq,
  type House,
} from "./data";
export function ConfigureShortcut({ href }: { href: string }) {
  const [visible, setVisible] = useState(false);
  const [nearForm, setNearForm] = useState(false);
  useEffect(() => {
    const primary = document.getElementById("configure-project");
    if (!primary) return;
    const forms = new Set<Element>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.target === primary)
            setVisible(entry.boundingClientRect.bottom < 64);
          else if (entry.isIntersecting) forms.add(entry.target);
          else forms.delete(entry.target);
        }
        setNearForm(forms.size > 0);
      },
      { rootMargin: "-64px 0px 0px" },
    );
    observer.observe(primary);
    document
      .querySelectorAll("#dzialka, #kontakt")
      .forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [href]);
  if (!visible) return null;
  return (
    <Link className="configureShortcut" data-near-form={nearForm} href={href}>
      <SlidersHorizontal size={19} /> Skonfiguruj ten dom
    </Link>
  );
}
export function Pic({
  id,
  alt = "",
  priority = false,
  sizes = "(max-width: 760px) 100vw, 52vw",
}: {
  id: string;
  alt?: string;
  priority?: boolean;
  sizes?: string;
}) {
  return (
    <Image
      src={"/" + id + ".webp"}
      fill
      alt={alt}
      sizes={sizes}
      quality={priority ? 88 : 75}
      preload={priority}
    />
  );
}
export function Button({
  href,
  children,
  variant = "",
}: {
  href: string;
  children: ReactNode;
  variant?: string;
}) {
  return (
    <Link className={"btn " + variant} href={href}>
      {children}
      <ArrowUpRight size={19} />
    </Link>
  );
}
const previews: Record<string, [string, string, string, string]> = {
  projekty: [
    "prenovi-130-0",
    "Wszystkie domy",
    "Porównaj metraże, ceny i wymagane wymiary działki. Wybierz projekt parterowy lub piętrowy z kolekcji STARTER i MASTER.",
    houses.length + " projektów · od " + houses[0].price + " zł",
  ],
  "prenovi-starter": [
    "prenovi-87-0",
    "Kolekcja STARTER",
    "Dwa parterowe domy z trzema sypialniami. Salon z jadalnią, kuchnia i część prywatna mieszczą się na jednym poziomie.",
    "87 i 103 m² · od " + houses[0].price + " zł",
  ],
  "prenovi-master": [
    "master-120-0",
    "Kolekcja MASTER",
    "Domy parterowe i piętrowe z dużymi przeszkleniami. W standardzie otrzymujesz stolarkę aluminiową, pompę ciepła i ogrzewanie podłogowe.",
    "8 projektów · od " +
      houses.find((h) => h.name.startsWith("MASTER"))?.price +
      " zł",
  ],
  konfigurator: [
    "prenovi-87-1",
    "Konfigurator 2D i 360°",
    "Dobierz wykończenie na wizualizacji domu. Obejrzyj front i ogród lub obróć model w widoku 360°.",
    "Zacznij konfigurację",
  ],
  porownanie: [
    "prenovi-113-0",
    "Porównaj domy",
    "Zestaw ceny, powierzchnie, liczbę sypialni i wymiary działki dla wybranych domów.",
    "Otwórz porównanie",
  ],
  dzialka: [
    "zakup-dzialki-0",
    "Dom na Twojej działce",
    "Wskaż działkę na mapie. Zobacz, które domy pasują do jej wymiarów i obejrzyj je w 3D.",
    "Sprawdź działkę",
  ],
  "katalog-prenovi": [
    "prenovi-160-0",
    "Katalog domów Prenovi",
    "Porównaj ceny i wymiary działek dla 10 domów. Zobacz rzuty wszystkich dostępnych układów w jednym pliku.",
    "Zajrzyj do katalogu",
  ],
  technologia: [
    "technologia-2",
    "Technologia",
    "Zajrzyj do fabryki w Adamowicach. Zobacz, jak powstają betonowe prefabrykaty i jak montujemy je na działce.",
    "Poznaj technologię",
  ],
  etapy: [
    "etapy-3",
    "Etapy budowy",
    "Sprawdź, co dzieje się po wyborze projektu i jak przebiegają prace od przygotowania działki po odbiór domu.",
    "Zobacz etapy",
  ],
  "pod-klucz": [
    "pod-klucz-1",
    "Wykończenie pod klucz",
    "Poznaj możliwości zaprojektowania i wykończenia wnętrz z partnerami Prenovi.",
    "Zobacz zakres prac",
  ],
  finansowanie: [
    "finansowanie-0",
    "Finansowanie",
    "Dowiedz się, jak przygotować się do rozmowy o kredycie na budowę domu prefabrykowanego.",
    "Sprawdź możliwości",
  ],
  "zakup-dzialki": [
    "zakup-dzialki-0",
    "Zakup działki",
    "Szukasz miejsca na dom? Sprawdź, jak możemy pomóc w wyborze gruntu i dopasowaniu projektu.",
    "Poznaj szczegóły",
  ],
  "o-nas": [
    "work1-1",
    "Kto buduje Twój dom?",
    "Prenovi to część grupy Novisa. Ściany i stropy produkujemy w Adamowicach, a dom montujemy na Twojej działce.",
    "Poznaj Prenovi",
  ],
  realizacje: [
    "work0-0",
    "Domy naszych klientów",
    "Zobacz, jak wyglądają domy Prenovi w trakcie montażu i po wykończeniu elewacji.",
    "Zobacz realizacje",
  ],
  blog: [
    "blog0-0",
    "Zanim zaczniesz budowę",
    "Jak wybrać działkę i na co zwrócić uwagę przy porównywaniu projektów? Przeczytaj nasze poradniki.",
    "Czytaj poradniki",
  ],
  kontakt: [
    "kontakt-1",
    "Odwiedź dom pokazowy",
    "Zobacz wnętrza MASTER 160 przy ul. Innej 2 na warszawskiej Białołęce. Umów termin z doradcą.",
    "Umów wizytę",
  ],
};
const companyIcons = {
  konfigurator: SlidersHorizontal,
  dzialka: LandPlot,
  porownanie: GitCompareArrows,
  "o-nas": Factory,
  realizacje: Images,
  blog: BookOpen,
  kontakt: MessagesSquare,
};
function MegaMenu({ index, close }: { index: number; close: () => void }) {
  const section = nav[index];
  const [active, preview] = useState(section.links[0][1]);
  const [image, title, desc, cta] = previews[active];
  const toolSlugs = ["konfigurator", "dzialka", "porownanie"];
  const groups =
    index === 0
      ? [
          {
            title: "Oferta domów",
            links: section.links.filter(
              ([, slug]) => !toolSlugs.includes(slug),
            ),
          },
          {
            title: "Narzędzia",
            links: toolSlugs.map(
              (slug) =>
                section.links.find(([, key]) => key === slug) ?? [
                  "Sprawdź działkę",
                  "dzialka",
                ],
            ),
          },
        ]
      : [
          {
            title: index === 1 ? "Budowa i usługi" : "Poznaj Prenovi",
            links: section.links,
          },
        ];
  const menuHref = (slug: string) =>
    slug === "dzialka" ? "/projekty/#dzialka" : "/" + slug + "/";
  return (
    <div
      className={
        "mega" +
        (index === 2 ? " companyMenu" : index === 0 ? " homesMenu" : "")
      }
      id={"mega-" + index}
    >
      <div className="wrap megaGrid">
        {groups.map((group) => (
          <div key={group.title} className="megaLinks">
            <div className="eyebrow">{group.title}</div>
            {group.links.map(([label, slug]) => {
              const Icon = companyIcons[slug as keyof typeof companyIcons];
              return (
                <Link
                  key={slug}
                  href={menuHref(slug)}
                  onClick={close}
                  data-preview={slug === active}
                  onPointerEnter={(e) => {
                    if (e.pointerType === "mouse") preview(slug);
                  }}
                  onFocus={() => preview(slug)}
                >
                  {Icon && (
                    <Icon
                      aria-hidden
                      size={20}
                      strokeWidth={1.7}
                      className="companyIcon"
                    />
                  )}
                  <span>{label}</span>
                  {(slug === "prenovi-starter" ||
                    slug === "prenovi-master") && (
                    <small>
                      <span>
                        {slug === "prenovi-starter"
                          ? "2 projekty"
                          : "8 projektów"}
                      </span>
                      <span>
                        od{" "}
                        {
                          houses.find((h) =>
                            h.name.startsWith(
                              slug === "prenovi-starter" ? "STARTER" : "MASTER",
                            ),
                          )?.price
                        }{" "}
                        zł
                      </span>
                    </small>
                  )}
                  <ArrowRight size={17} />
                </Link>
              );
            })}
          </div>
        ))}
        <Link href={menuHref(active)} className="menuPreview" onClick={close}>
          <div className="photo">
            <Pic
              key={image}
              id={image}
              sizes={index === 2 ? "(max-width: 930px) 1px, 62vw" : "33vw"}
            />
          </div>
          <div className="previewInfo">
            <strong>{title}</strong>
            <p>{desc}</p>
            <span>
              {cta}
              <ArrowUpRight size={18} />
            </span>
          </div>
        </Link>
      </div>
    </div>
  );
}
export function Header() {
  const [open, set] = useState(-1),
    [mobile, toggle] = useState(false);
  const path = usePathname(),
    ref = useRef<HTMLElement>(null);
  function close() {
    set(-1);
    toggle(false);
  }
  useEffect(close, [path]);
  useEffect(() => {
    const compact = window.matchMedia("(max-width: 930px)");
    compact.addEventListener("change", close);
    return () => compact.removeEventListener("change", close);
  }, []);
  useEffect(() => {
    const tap = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) close();
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        ref.current
          ?.querySelector<HTMLButtonElement>(
            mobile ? ".hamb" : "nav button[aria-expanded=true]",
          )
          ?.focus();
        close();
      }
    };
    document.addEventListener("pointerdown", tap);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("pointerdown", tap);
      document.removeEventListener("keydown", key);
    };
  }, [mobile]);
  return (
    <header
      className={open !== -1 || mobile ? "navOpen" : ""}
      ref={ref}
      onBlur={(e) => {
        if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget))
          close();
      }}
    >
      <div className="wrap bar">
        <Link href="/" aria-label="Prenovi — strona główna" onClick={close}>
          <Image width={152} height={26} src="/logo.svg" alt="Prenovi" />
        </Link>
        <nav
          id="navigation"
          aria-label="Menu główne"
          className={mobile ? "shown" : ""}
        >
          {nav.map((n, i) => (
            <div key={i}>
              <button
                aria-controls={open === i ? "mega-" + i : undefined}
                aria-expanded={open === i}
                onClick={() => set(open === i ? -1 : i)}
              >
                {n.title}
                <ChevronDown size={16} />
              </button>
              {open === i && <MegaMenu key={i} index={i} close={close} />}
            </div>
          ))}
          <a className="mobileTel" href="tel:+48795700707">
            +48 795 700 707
          </a>
        </nav>
        <div className="actions">
          <a
            href="tel:+48795700707"
            className="tel"
            aria-label="Zadzwoń pod numer 795 700 707"
          >
            <Phone size={36} strokeWidth={1.9} aria-hidden="true" />
            <span>795 700 707</span>
          </a>
          <Button href="/konfigurator/">Skonfiguruj swój dom</Button>
          <button
            className="hamb"
            aria-label="Menu"
            aria-controls="navigation"
            aria-expanded={mobile}
            onClick={() => {
              toggle(!mobile);
              set(-1);
            }}
          >
            {mobile ? <X /> : <Menu />}
          </button>
        </div>
      </div>
    </header>
  );
}
const heroHomes = [...featured, houses.find((h) => h.slug === "prenovi-160")!];
export function Hero() {
  const [i, set] = useState(0),
    reduced = useReducedMotion(),
    h = heroHomes[i];
  return (
    <section className="hero">
      <motion.div
        className={"back scene" + i}
        key={i}
        initial={{ opacity: 0.65 }}
        animate={{ opacity: 1 }}
        transition={{ duration: reduced ? 0 : 0.45 }}
      >
        <Pic
          id={h.slug === "prenovi-87" ? "large-1" : h.pics[0]}
          alt={"Wizualizacja " + h.name}
          priority
          sizes="100vw"
        />
      </motion.div>
      <div className="wrap heroInner">
        <motion.div
          className="intro"
          initial={{ y: 12 }}
          animate={{ y: 0 }}
          transition={{ duration: reduced ? 0 : 0.5, ease: "easeOut" }}
        >
          <div className="eyebrow">Domy z prefabrykatów betonowych</div>
          <h1>
            Twój dom
            <br />w 4 miesiące<span>.</span>
          </h1>
          <p>
            Stan deweloperski od <strong>480 000 zł brutto</strong>.<br />
            Termin liczymy od wejścia ekipy na gotową działkę.
          </p>
          <div className="buttons">
            <Button href="/projekty/">Zobacz domy i ceny</Button>
            <Link className="sub" href="/konfigurator/">
              Konfigurator 2D i 360° <ArrowRight size={19} />
            </Link>
          </div>
        </motion.div>
        <div className="heroFoot">
          <a href="#linie-domow" className="scroll">
            <ArrowDown size={17} /> Odkryj linie domów
          </a>
          <div className="switch">
            <Link href={"/" + h.slug + "/"} aria-live="polite">
              {h.name} <span>{h.area} m²</span>
              <ArrowUpRight size={18} />
            </Link>
            <button
              aria-label="Poprzedni dom"
              onClick={() => set((i + heroHomes.length - 1) % heroHomes.length)}
            >
              <ChevronLeft />
            </button>
            <button
              aria-label="Następny dom"
              onClick={() => set((i + 1) % heroHomes.length)}
            >
              <ChevronRight />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
export function Steps() {
  const [i, set] = useState(0);
  return (
    <section className="wrap space split">
      <div>
        <div className="eyebrow">Etapy budowy</div>
        <h2>Jak powstaje Twój dom?</h2>
        {steps.map(([t, b], j) => (
          <div key={t} className="row">
            <button onClick={() => set(j)} aria-expanded={i === j}>
              <small>0{j + 1}</small>
              {t}
              {i === j ? <ArrowRight /> : <Plus />}
            </button>
            {i === j && <p>{b}</p>}
          </div>
        ))}
      </div>
      <div className="photo tall">
        <Pic id={steps[i][2]} alt={steps[i][0]} />
      </div>
    </section>
  );
}
export function FAQ() {
  return (
    <section className="wrap split space">
      <div>
        <div className="eyebrow">FAQ</div>
        <h2>Częste pytania</h2>
      </div>
      <div>
        {faq.map(([q, a]) => (
          <details key={q} className="row">
            <summary>
              {q}
              <Plus />
            </summary>
            <p>{a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
export function Gallery({
  pics,
  name,
  photographs,
  projectGrid = false,
}: {
  projectGrid?: boolean;
  photographs?: { width: number; height: number; label: string }[];
  pics: string[];
  name: string;
}) {
  const [i, set] = useState(0),
    dialog = useRef<HTMLDialogElement>(null),
    tx = useRef(0);
  function change(n: number) {
    set((i + n + pics.length) % pics.length);
  }
  function stage(big: boolean) {
    return (
      <div
        className={"stage " + (big ? "expanded" : "")}
        onTouchStart={(e) => (tx.current = e.touches[0].clientX)}
        onTouchEnd={(e) => {
          const delta = tx.current - e.changedTouches[0].clientX;
          if (Math.abs(delta) > 50) change(Math.sign(delta));
        }}
      >
        <Pic
          id={pics[i]}
          alt={photographs?.[i]?.label || name + " — widok " + (i + 1)}
          sizes={big ? "95vw" : "(max-width:760px) 100vw,55vw"}
          priority={!big}
        />
        <button
          className="zoom"
          aria-label={big ? "Zamknij" : "Powiększ"}
          onClick={() =>
            big ? dialog.current?.close() : dialog.current?.showModal()
          }
        >
          {big ? <X /> : <Maximize2 size={20} />}
        </button>
        {pics.length > 1 && (
          <div className="pager">
            <button aria-label="Poprzednie zdjęcie" onClick={() => change(-1)}>
              <ChevronLeft />
            </button>
            <span>
              {i + 1} / {pics.length}
            </span>
            <button aria-label="Następne zdjęcie" onClick={() => change(1)}>
              <ChevronRight />
            </button>
          </div>
        )}
      </div>
    );
  }
  return (
    <div className="gallery">
      {projectGrid ? (
        <div className="projectGrid">
          {pics.slice(1).map((id, index) => (
            <button
              type="button"
              className="workTile"
              key={id}
              aria-label={`Powiększ wizualizację ${index + 1} · ${name}`}
              onClick={() => {
                set(index + 1);
                dialog.current?.showModal();
              }}
            >
              <Pic
                id={id}
                alt={`${name} – wizualizacja ${index + 1}`}
                sizes="(max-width:640px) 46vw, (max-width:960px) 32vw, 26vw"
              />
              <span>
                <Maximize2 size={18} />
              </span>
            </button>
          ))}
        </div>
      ) : photographs ? (
        <div className="workMosaic">
          {pics.map((id, index) => {
            const { width, height, label } = photographs[index];
            return (
              <button
                type="button"
                className="workTile"
                key={id}
                aria-label={
                  "Powiększ zdjęcie " +
                  (index + 1) +
                  (label ? " · " + label : "")
                }
                onClick={() => {
                  set(index);
                  dialog.current?.showModal();
                }}
              >
                <Image
                  src={"/" + id + ".webp"}
                  alt={label || name + " · zdjęcie " + (index + 1)}
                  width={width}
                  height={height}
                  sizes="(max-width:640px) 94vw,(max-width:950px) 45vw, 33vw"
                  quality={88}
                  loading={index < 3 ? "eager" : "lazy"}
                />
                <span>
                  <Maximize2 size={18} />
                </span>
              </button>
            );
          })}
        </div>
      ) : (
        stage(false)
      )}
      <dialog
        aria-label={name + " · galeria"}
        ref={dialog}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") change(1);
          if (e.key === "ArrowLeft") change(-1);
        }}
      >
        {stage(true)}
      </dialog>
    </div>
  );
}
const ParcelFinder = dynamic(() => import("./ParcelFinder"), {
  ssr: false,
  loading: () => <p>Wczytuję mapę…</p>,
});
function QuoteChoices({
  name,
  options,
  selected,
  onSelect,
}: {
  name: string;
  options: string[];
  selected?: string;
  onSelect?: (value: string) => void;
}) {
  const [picked, pick] = useState("");
  const optional = selected === undefined;
  const value = selected ?? picked;
  return (
    <div role="group" aria-label={name} className={lead.choiceGroup}>
      <div className={lead.choiceTitle}>
        {name} {optional && <small>opcjonalnie</small>}
      </div>
      <input type="hidden" name={name} value={value} />
      <div className={lead.choices} data-count={options.length}>
        {options.map((option) => (
          <button
            type="button"
            key={option}
            aria-pressed={value === option}
            onClick={() => {
              if (optional) pick(value === option ? "" : option);
              else onSelect?.(option);
            }}
          >
            {option === "Telefon" && <Phone size={16} aria-hidden />}
            {option === "E-mail" && <Mail size={16} aria-hidden />}
            {option}
          </button>
        ))}
      </div>
    </div>
  );
}

export function Form({
  project,
  model = project?.name ?? "",
  plot = false,
  topic,
  invitation,
  configuration,
}: {
  project?: House;
  model?: string;
  configuration?: string;
  plot?: boolean;
  topic?: string;
  invitation?: string;
}) {
  const id = useId();
  const panel = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const [step, setStep] = useState<1 | 2>(1);
  const [invalid, setInvalid] = useState("");
  const { selection, save } = usePlot();
  const saved = plot ? selection : null;
  const parcel = saved ? saved.parcel.id + " · " + saved.parcel.town : "";
  const [plotText, setPlotText] = useState(parcel);
  const dialog = useRef<HTMLDialogElement>(null);
  const [mapOpen, setMapOpen] = useState(false);
  const embedded = configuration !== undefined;
  const [configured, setConfigured] = useState("");
  const [variant, configure] = useState("");
  const [phone, tel] = useState(true),
    [file, attach] = useState(false),
    [preview, show] = useState<string[][]>([]);
  const location = usePathname();
  const picked = model || saved?.model || configured;
  const plotHouse = project ?? houses.find((house) => house.name === picked);
  const firstStep = plot ? "Działka" : picked ? "Twój projekt" : "Twoje plany";
  useEffect(() => {
    setReady(true);
    setStep(1);
    show([]);
    const q = new URLSearchParams(window.location.search);
    if (location === "/kontakt/" || location === "/kontakt") {
      const valid = houses.find((h) => h.name === q.get("model"))?.name || "";
      setConfigured(valid);
      configure(q.get("wariant")?.slice(0, 500) || "");
    } else {
      setConfigured("");
      configure("");
    }
  }, [location, model]);
  useEffect(() => {
    if (!plot) return;
    setStep(1);
    setPlotText(parcel);
    show([]);
  }, [plot, parcel]);
  useEffect(() => {
    if (plot && saved?.model && !model) {
      setStep(1);
      setInvalid("");
      show([]);
    }
  }, [plot, saved?.model, model]);
  useEffect(() => {
    if (embedded) show([]);
  }, [configuration, embedded]);
  function changeStep(next: 1 | 2, rows: string[][] = []) {
    setInvalid("");
    setStep(next);
    show(rows);
    requestAnimationFrame(() => {
      const current = panel.current;
      if (!current) return;
      current.focus({ preventScroll: true });
      if (embedded) {
        current.parentElement?.scrollTo({ top: 0, behavior: "instant" });
        return;
      }
      const { top, bottom } = current.getBoundingClientRect();
      if (top < 94 || bottom > window.innerHeight) {
        current.scrollIntoView({ block: "start", behavior: "instant" });
      }
    });
  }

  function validation(name: string) {
    return invalid === name
      ? ({ "aria-invalid": true, "aria-describedby": id + "-error" } as const)
      : {};
  }

  function error(name: string, message: string) {
    return (
      invalid === name && (
        <span className={lead.error} role="alert" id={id + "-error"}>
          {message}
        </span>
      )
    );
  }

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const first = e.currentTarget.querySelector<
      HTMLInputElement | HTMLSelectElement
    >("input:invalid, select:invalid");
    if (first) {
      setInvalid(first.name);
      first.focus({ preventScroll: true });
      first.scrollIntoView({ block: "nearest", behavior: "instant" });
      return;
    }
    if (step === 1) {
      changeStep(2);
      return;
    }
    const rows = Array.from(new FormData(e.currentTarget)).map(([k, v]) => [
      k,
      typeof v === "string" ? v : v.name,
    ]);
    changeStep(
      2,
      rows.filter((r) => r[1].trim()),
    );
  }
  const finish = embedded
    ? configuration
    : picked && picked === configured
      ? variant
      : "";
  const timing = (
    <>
      <QuoteChoices
        name="Region"
        options={[
          "Mazowieckie",
          "Trójmiasto +30 km",
          "Wrocław +30 km",
          "Inny region",
        ]}
      />
      <QuoteChoices
        name="Start budowy"
        options={[
          "Do 6 miesięcy",
          "6–12 miesięcy",
          "Za ponad rok",
          "Jeszcze nie wiem",
        ]}
      />
    </>
  );
  const formPanel = (
    <div
      ref={panel}
      tabIndex={-1}
      role="group"
      className={embedded ? lead.panel + " " + lead.quote : lead.panel}
      aria-label={
        preview.length
          ? "Podgląd zgłoszenia"
          : step === 1
            ? "Krok 1 z 2. " + firstStep
            : "Krok 2 z 2. Dane kontaktowe"
      }
    >
      {plot && (
        <dialog
          className="plotDialog"
          aria-labelledby={id + "-parcel"}
          ref={dialog}
          onClose={() => setMapOpen(false)}
        >
          <div className="plotHeader">
            <h3 id={id + "-parcel"}>Wybierz działkę na mapie</h3>
            <button
              type="button"
              onClick={() => dialog.current?.close()}
              aria-label="Zamknij mapę"
            >
              <X size={20} />
            </button>
          </div>
          {mapOpen && (
            <ParcelFinder
              onConfirm={(p) => {
                if (p.id !== saved?.parcel.id) save({ parcel: p });
                setPlotText(p.id + " · " + p.town);
                dialog.current?.close();
              }}
            />
          )}
        </dialog>
      )}
      <form
        hidden={!!preview.length}
        noValidate
        onSubmit={submit}
        onChange={(e) => {
          if (
            invalid &&
            e.target instanceof HTMLElement &&
            (e.target.getAttribute("name") === invalid ||
              (!embedded &&
                e.target.matches(
                  '[type="checkbox"], [name="Preferowana forma kontaktu"]',
                )))
          ) {
            setInvalid("");
          }
        }}
      >
        <ol className={lead.progress} aria-label="Etapy formularza">
          <li aria-current={step === 1 ? "step" : undefined}>
            <span>
              {step === 1 ? "1" : <Check size={16} aria-label="Ukończono" />}
            </span>
            {firstStep}
          </li>
          <li aria-current={step === 2 ? "step" : undefined}>
            <span>2</span>
            Dane kontaktowe
          </li>
        </ol>
        {project && !plot && (
          <div className={lead.chosen}>
            <div>
              <Pic id={project.pics[0]} alt={project.name} sizes="160px" />
            </div>
            <div>
              <strong>{project.name}</strong>
              <span>
                {project.type} · {project.area} m²
              </span>
              <span>{project.bedrooms} sypialnie</span>
            </div>
          </div>
        )}
        <fieldset hidden={step !== 1} disabled={!ready} aria-label={firstStep}>
          {topic && <input type="hidden" name="Temat" value={topic} />}
          {picked && <input type="hidden" name="Model" value={picked} />}
          {finish && (
            <details className="selectedFinish">
              <summary>
                Wybrana konfiguracja <ChevronDown size={17} />
              </summary>
              <input type="hidden" name="Konfiguracja" value={finish} />
              <div>{finish}</div>
            </details>
          )}
          {plot && (
            <>
              <div className="plotField">
                <div>
                  <button
                    type="button"
                    onClick={() => {
                      setMapOpen(true);
                      dialog.current?.showModal();
                    }}
                  >
                    <MapPin size={16} />
                    {parcel && plotText === parcel
                      ? "Zmień działkę na mapie"
                      : "Wybierz działkę na mapie"}
                  </button>
                  {plotText && (
                    <button
                      type="button"
                      onClick={() => {
                        setPlotText("");
                        if (saved) save(null);
                      }}
                    >
                      Usuń
                    </button>
                  )}
                </div>
                <label>
                  Adres lub numer działki i miejscowość{" "}
                  <small>opcjonalnie</small>
                  <input
                    name="Działka"
                    placeholder="np. Marki, Andersa 1"
                    value={plotText}
                    onChange={(e) => setPlotText(e.target.value)}
                  />
                </label>
              </div>
              <label className={"check " + lead.attachment}>
                <input
                  type="checkbox"
                  checked={file}
                  onChange={() => attach(!file)}
                />
                Dołącz plan działki
              </label>
              {file && (
                <label>
                  Plan działki (JPG, PNG, PDF do 5 MB)
                  <input
                    required
                    type="file"
                    name="Plan"
                    {...validation("Plan")}
                    accept=".jpeg,.jpg,.png,.pdf"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      e.target.setCustomValidity(
                        f &&
                          (f.size > 5242880 ||
                            !/[.](jpe?g|png|pdf)$/i.test(f.name))
                          ? "Wybierz JPG, PNG lub PDF do 5 MB."
                          : "",
                      );
                    }}
                  />
                  {error(
                    "Plan",
                    "Dołącz plik JPG, PNG lub PDF do 5 MB albo odznacz opcję dołączenia planu.",
                  )}
                </label>
              )}
            </>
          )}
          {!plot && topic !== "Poszukiwanie działki" && (
            <QuoteChoices
              name="Działka"
              options={["Mam działkę", "Kupuję", "Szukam"]}
            />
          )}
          {plot ? (
            <details className={lead.extra}>
              <summary>
                Region i start budowy <small>opcjonalnie</small>
                <ChevronDown size={17} />
              </summary>
              {timing}
            </details>
          ) : (
            timing
          )}
        </fieldset>
        <fieldset
          hidden={step !== 2}
          disabled={step !== 2}
          aria-label="Dane kontaktowe"
          className={embedded ? lead.quoteContact : undefined}
        >
          <div className={embedded ? undefined : lead.contactRow}>
            <label>
              Imię
              <input
                name="Imię"
                autoComplete="given-name"
                placeholder={embedded ? "np. Anna" : undefined}
                required
                pattern=".*\S.*"
                {...validation("Imię")}
              />
              {error("Imię", "Wpisz imię.")}
            </label>
            {!embedded && (
              <QuoteChoices
                name="Preferowana forma kontaktu"
                options={["Telefon", "E-mail"]}
                selected={phone ? "Telefon" : "E-mail"}
                onSelect={(value) => tel(value === "Telefon")}
              />
            )}
          </div>
          <label>
            Numer telefonu {!embedded && !phone && <small>opcjonalnie</small>}
            <input
              type="tel"
              name="Telefon"
              autoComplete="tel"
              placeholder={embedded ? "np. 500 123 456" : undefined}
              required={embedded || phone}
              pattern="(?:[+]48 ?)?(?:[0-9] ?){9}"
              {...validation("Telefon")}
            />
            {error(
              "Telefon",
              "Wpisz 9 cyfr, np. 500 123 456. Możesz dodać +48.",
            )}
          </label>
          <label>
            Adres e-mail {!embedded && phone && <small>opcjonalnie</small>}
            <input
              type="email"
              name="E-mail"
              autoComplete="email"
              placeholder={embedded ? "np. anna@example.com" : undefined}
              required={embedded || !phone}
              pattern=".+@.+\..+"
              {...validation("E-mail")}
            />
            {error("E-mail", "Wpisz pełny adres e-mail, np. anna@example.com.")}
          </label>
          {embedded && (
            <>
              <QuoteChoices
                name="Preferowana forma kontaktu"
                options={["Telefon", "E-mail"]}
                selected={phone ? "Telefon" : "E-mail"}
                onSelect={(value) => tel(value === "Telefon")}
              />
              <fieldset className={lead.consents}>
                <legend>
                  Chcę otrzymywać oferty Prenovi <small>opcjonalnie</small>
                </legend>
                <label>
                  <input
                    type="checkbox"
                    name="Oferty telefoniczne"
                    value="Tak"
                  />
                  Telefonicznie
                </label>
                <label>
                  <input type="checkbox" name="Oferty e-mail" value="Tak" />
                  E-mailem
                </label>
              </fieldset>
            </>
          )}
          <p className="note">
            Administratorem danych jest Prenovi sp. z o.o.{" "}
            {!embedded && "Użyjemy ich tylko do odpowiedzi na zgłoszenie. "}
            <Link
              href="/polityka-prywatnosci/"
              target={embedded ? "_blank" : undefined}
              rel={embedded ? "noopener" : undefined}
            >
              Polityka prywatności
            </Link>
            .
            <br />
            Wersja demonstracyjna. Dane pozostają w tej przeglądarce.
          </p>
        </fieldset>
        <div className={lead.actions}>
          {step === 2 && !project && (
            <button
              className={lead.back}
              type="button"
              onClick={() => changeStep(1)}
            >
              <ArrowLeft size={17} /> Wstecz
            </button>
          )}
          <button
            type="submit"
            disabled={!ready}
            className={"btn " + (plot || embedded ? "dark" : "")}
          >
            {step === 1
              ? topic
                ? "Przejdź do kontaktu"
                : "Dalej"
              : "Podgląd zgłoszenia"}{" "}
            <ArrowRight size={18} />
          </button>
        </div>
      </form>
      {!!preview.length && (
        <div role="status" className="preview">
          <Check />
          <h3>Podgląd zgłoszenia</h3>
          {preview.map(([k, v]) => (
            <p key={k}>
              <b>{k}</b> · {v}
            </p>
          ))}
          <p>To jest demo. Zgłoszenie nie zostało wysłane.</p>
          <button className="btn" onClick={() => changeStep(2)}>
            Wróć do edycji
          </button>
        </div>
      )}
    </div>
  );
  if (embedded) return formPanel;
  if (plot)
    return (
      <section id="dzialka" className={lead.verification}>
        <div className={"wrap " + lead.verifyBox}>
          <div className={lead.land}>
            <Pic
              id={plotHouse?.pics[0] ?? "large-1"}
              alt={plotHouse?.name ?? "Dom Prenovi w ogrodzie"}
              sizes="(max-width:760px) 100vw, 45vw"
            />
            {plotHouse && (
              <div className={lead.dimensions}>
                <strong>{plotHouse.name}</strong>
                <span>
                  {plotHouse.type} · {plotHouse.area} m²
                </span>
                <div>
                  <LandPlot size={20} /> Minimalna działka{" "}
                  <b>{plotHouse.plot} m</b>
                </div>
              </div>
            )}
          </div>
          <div className={lead.verifyCopy}>
            <div className="eyebrow">Bezpłatna weryfikacja</div>
            <h2>
              {project
                ? `Sprawdź, czy ${project.name} pasuje do Twojej działki`
                : "Poproś o sprawdzenie działki"}
            </h2>
            {formPanel}
          </div>
        </div>
      </section>
    );
  return (
    <section className="ink" id="kontakt">
      <div className="wrap split space inquiry">
        <div>
          <div className="eyebrow">{topic || "Kontakt"}</div>
          <h2>
            {invitation ||
              (project
                ? "Porozmawiajmy o projekcie " + project.name
                : "Porozmawiajmy o Twoim domu")}
          </h2>
          <p>
            {preview.length
              ? "Sprawdź dane. Możesz jeszcze wrócić i je poprawić."
              : step === 2
                ? "Podaj imię i wybierz, czy wolisz kontakt telefoniczny, czy e-mailowy."
                : project
                  ? "Powiedz nam, na jakim etapie jesteś. Doradca pomoże Ci zaplanować kolejne kroki."
                  : topic === "Finansowanie budowy"
                    ? "Omów z ekspertem Finamax swój budżet i dokumenty potrzebne do wniosku. Możesz zacząć przed wyborem domu."
                    : "Zaznacz, co już wiesz o budowie. Pozostałe szczegóły ustalimy podczas rozmowy."}
          </p>
        </div>
        {formPanel}
        <div>
          <a className="bigTel" href="tel:+48795700707">
            +48 795 700 707
          </a>
          <a href="mailto:sprzedaz@prenovi.pl">sprzedaz@prenovi.pl</a>
        </div>
      </div>
    </section>
  );
}

export function Listings({ filter, home }: { filter: string; home: boolean }) {
  const [type, kind] = useState(""),
    [budget, limit] = useState(""),
    [beds, rooms] = useState("");
  useEffect(() => {
    if (home || filter) return;
    const params = new URLSearchParams(location.search);
    kind(types.find((v) => v === params.get("typ")) || "");
    limit(budgets.find((v) => v === params.get("budzet")) || "");
    rooms(bedrooms.find((v) => v === params.get("sypialnie")) || "");
  }, [home, filter]);
  function apply(nextType: string, nextBudget: string, nextBeds: string) {
    kind(nextType);
    limit(nextBudget);
    rooms(nextBeds);
    if (filter || home) return;
    const url = new URL(location.href);
    const params = new URL(
      projectLink(nextType, nextBudget, nextBeds),
      location.origin,
    ).searchParams;
    for (const key of ["typ", "budzet", "sypialnie"]) {
      if (params.has(key)) url.searchParams.set(key, params.get(key)!);
      else url.searchParams.delete(key);
    }
    history.replaceState(null, "", url);
  }
  const list = home ? featured : matchingHomes(type, budget, beds, filter);
  return (
    <>
      {!home && (
        <div className="criteria">
          <label>
            Budżet brutto
            <select
              value={budget}
              onChange={(e) => apply(type, e.target.value, beds)}
            >
              <option value="">Bez limitu</option>
              {budgets.map((v) => (
                <option value={v} key={v}>
                  Do {Number(v) / 1000} 000 zł
                </option>
              ))}
            </select>
          </label>
          <label>
            Typ domu
            <select
              value={type}
              onChange={(e) => apply(e.target.value, budget, beds)}
            >
              <option value="">Dowolny</option>
              <option>Parterowy</option>
              <option>Piętrowy</option>
            </select>
          </label>
          <label>
            Sypialnie
            <select
              value={beds}
              onChange={(e) => apply(type, budget, e.target.value)}
            >
              <option value="">Dowolna liczba</option>
              <option>3</option>
              <option>4</option>
            </select>
          </label>
          <button className="sub" onClick={() => apply("", "", "")}>
            Wyczyść filtry
          </button>
        </div>
      )}
      {!list.length && (
        <p role="status">
          Brak domów spełniających te warunki. Zmień kolekcję lub wyczyść
          filtry.
        </p>
      )}
      <div className="cards">
        {list.map((h, i) => (
          <Link key={h.slug} href={"/" + h.slug + "/"} className="card">
            <div className="photo">
              <Pic alt={h.name} id={h.pics[0]} priority={!home && i < 2} />
              <span className="tag">{h.type}</span>
              {priceInZloty(h) === lowestPrice && (
                <span className="tag lowestPrice">
                  <Flame aria-hidden="true" size={17} fill="currentColor" />
                  Najniższa cena
                </span>
              )}
            </div>
            <div className="cardTitle">
              <h3>{h.name}</h3>
              <b>{h.price} zł brutto</b>
            </div>
            <p>
              {h.area} m² &nbsp; · &nbsp; {h.bedrooms} sypialnie &nbsp; · &nbsp;{" "}
              {h.levels === 1 ? "1 kondygnacja" : "2 kondygnacje"}
            </p>
          </Link>
        ))}
      </div>
    </>
  );
}
export function Compare() {
  const [pair, update] = useState(featured);
  return (
    <section className="wrap space">
      <div className="eyebrow">Katalog</div>
      <h1>Porównaj domy</h1>
      <div className="compare">
        <div className="pair">
          <b>Model</b>
          {pair.map((h, i) => (
            <div key={i}>
              <select
                aria-label={"Dom " + (i + 1)}
                value={h.slug}
                onChange={(e) =>
                  update(
                    pair.map((p, j) =>
                      j === i
                        ? houses.find((v) => v.slug === e.target.value)!
                        : p,
                    ),
                  )
                }
              >
                {houses.map((o) => (
                  <option
                    key={o.slug}
                    value={o.slug}
                    disabled={o === pair[1 - i]}
                  >
                    {o.name}
                  </option>
                ))}
              </select>
              <Link href={"/" + h.slug + "/"}>
                <div className="photo">
                  <Pic id={h.pics[0]} alt={h.name} />
                </div>
                Zobacz projekt <ArrowUpRight size={16} aria-hidden />
              </Link>
            </div>
          ))}
        </div>
        <div>
          <span>Cena brutto</span>
          {pair.map((h) => (
            <b key={h.slug}>{h.price} zł</b>
          ))}
        </div>
        {specs(pair[0]).map(([label, v], j) => (
          <div key={label}>
            <span>{label}</span>
            <b>{v}</b>
            <b>{specs(pair[1])[j][1]}</b>
          </div>
        ))}
      </div>
      <Button href="/kontakt/">Zapytaj doradcę</Button>
    </section>
  );
}
