"use client";
import { useEffect, useRef, useState, type PointerEvent } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Copy,
  Download,
  Mail,
  Pencil,
  Share2,
  X,
} from "lucide-react";
import { Scene, type Choice } from "./HousePreview";
import { elevations, previewRatio, type View } from "./elevations";
import type { House } from "./data";
import styles from "./ConfigSummary.module.css";

export type Group = { title: string; rows: string[] };
type Props = {
  mailEnabled: boolean;
  house: House;
  choice: Choice;
  hasAngle: boolean;
  groups: Group[];
  code: string;
  close: () => void;
  edit: (i: number) => void;
  ask: (shot: View) => void;
};
const labels = {
  front: "Front",
  garden: "Ogród",
  angle: "Wejście",
  side: "Bok",
};

export function ConfigSummary({
  mailEnabled,
  house,
  choice,
  hasAngle,
  groups,
  code,
  close,
  edit,
  ask,
}: Props) {
  const drawer = useRef<HTMLDialogElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const drag = useRef<{ id: number; x: number; start: number } | null>(null);
  const [index, show] = useState(0);
  const [sharing, share] = useState(false);
  const [sendOpen, setSendOpen] = useState(false);
  const [copied, confirm] = useState(false);
  const [busy, working] = useState(false);
  const [error, warn] = useState("");
  const views: View[] = hasAngle
    ? ["angle", "front", "garden"]
    : ["front", "garden"];
  if (elevations[house.slug]?.side) views.push("side");
  const shot = views[index];
  const url = new URL(location.pathname, location.origin);
  url.searchParams.set("wariant", code);
  useEffect(() => {
    const el = drawer.current!;
    el.showModal();
    return () => el.close();
  }, []);
  function dismiss(next: () => void) {
    drawer.current?.close();
    next();
  }
  function goTo(i: number, keyboard = false) {
    const el = track.current!;
    const next = (i + views.length) % views.length;
    el.scrollTo({
      left: el.clientWidth * next,
      behavior: keyboard ? "instant" : "auto",
    });
  }
  function startDrag(e: PointerEvent<HTMLDivElement>) {
    // Let the browser handle touch swipes and vertical drawer scrolling.
    if (e.pointerType === "touch" || e.button !== 0 || !e.isPrimary) return;
    const el = e.currentTarget;
    el.setPointerCapture(e.pointerId);
    drag.current = { id: e.pointerId, x: e.clientX, start: el.scrollLeft };
    el.dataset.dragging = "true";
  }
  function finishDrag(e: PointerEvent<HTMLDivElement>) {
    const origin = drag.current;
    if (!origin || origin.id !== e.pointerId) return;
    drag.current = null;
    const el = e.currentTarget;
    const distance = el.scrollLeft - origin.start;
    const from = Math.round(origin.start / el.clientWidth);
    const offset =
      Math.abs(distance) > el.clientWidth * 0.15 ? Math.sign(distance) : 0;
    delete el.dataset.dragging;
    goTo(Math.max(0, Math.min(views.length - 1, from + offset)));
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(url.href);
      confirm(true);
    } catch {
      drawer.current?.querySelector<HTMLInputElement>("#variant-url")?.select();
      warn("Skopiuj zaznaczony link ręcznie.");
    }
  }
  async function download() {
    working(true);
    warn("");
    try {
      const { downloadVariant } = await import("./variantPdf");
      const picture = track.current?.children[index];
      const svg = picture?.querySelector<SVGSVGElement>('svg[role="img"]');
      if (
        !svg ||
        svg.dataset.shot !== shot ||
        picture?.querySelector('[aria-busy="true"]')
      )
        throw Error("Loading");
      await downloadVariant({
        svg,
        house,
        groups,
        link: url.href,
        view: labels[shot],
      });
    } catch {
      warn(
        "Nie udało się przygotować PDF. Poczekaj na załadowanie zdjęcia i spróbuj ponownie.",
      );
    } finally {
      working(false);
    }
  }
  return (
    <dialog
      className={styles.drawer}
      ref={drawer}
      data-slide=""
      aria-labelledby="summary-title"
      onCancel={(event) => {
        event.preventDefault();
        dismiss(close);
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) dismiss(close);
      }}
    >
      <div className={styles.heading}>
        <h2 id="summary-title">Podsumowanie</h2>
        <button
          onClick={() => dismiss(close)}
          aria-label="Zamknij podsumowanie"
        >
          <X size={22} />
        </button>
      </div>
      <div className={styles.content}>
        <div
          role="group"
          aria-label="Ujęcia domu"
          onKeyDown={(e) => {
            if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
            e.preventDefault();
            goTo(index + (e.key === "ArrowRight" ? 1 : -1), true);
          }}
        >
          <div
            className={styles.picture}
            style={{ aspectRatio: previewRatio(house.slug) }}
          >
            <div
              ref={track}
              className={styles.track}
              tabIndex={0}
              aria-label="Przesuwaj, aby zmienić ujęcie"
              onPointerDown={startDrag}
              onPointerMove={(e) => {
                const origin = drag.current;
                if (origin && origin.id === e.pointerId)
                  e.currentTarget.scrollLeft =
                    origin.start + origin.x - e.clientX;
              }}
              onPointerUp={finishDrag}
              onLostPointerCapture={finishDrag}
              onScroll={({ currentTarget: el }) => {
                if (!el.clientWidth) return;
                const i = Math.round(el.scrollLeft / el.clientWidth);
                show(Math.max(0, Math.min(views.length - 1, i)));
              }}
            >
              {views.map((view, i) => (
                <div
                  key={view}
                  className={styles.slide}
                  aria-hidden={i !== index}
                >
                  <Scene
                    house={house}
                    hasAngle={hasAngle}
                    shot={view}
                    choice={choice}
                    full
                    cover
                    onlyActive
                    entrance={false}
                  />
                </div>
              ))}
            </div>
          </div>
          <div className={styles.dots}>
            {views.map((view, i) => (
              <button
                key={view}
                aria-label={labels[view]}
                aria-pressed={i === index}
                onClick={(e) => goTo(i, e.detail === 0)}
              />
            ))}
          </div>
        </div>
        <div className={styles.name}>
          <h3>{house.name}</h3>
          <span>
            {house.area} m² · {house.type.toLowerCase()}
          </span>
        </div>
        <button
          type="button"
          className={styles.emailToggle}
          aria-expanded={sendOpen}
          aria-controls="variant-email"
          onClick={() => {
            setSendOpen(!sendOpen);
            share(false);
            warn("");
          }}
        >
          <Mail size={18} aria-hidden /> Wyślij na mój e-mail
        </button>
        <div id="variant-email" hidden={!sendOpen}>
          <VariantEmail
            live={mailEnabled}
            link={url.href}
            house={house}
            code={code}
          />
        </div>
        <div className={styles.tools}>
          <button
            aria-expanded={sharing}
            onClick={() => {
              share(!sharing);
              setSendOpen(false);
              confirm(false);
              warn("");
            }}
          >
            <Share2 size={17} />
            Udostępnij
          </button>
          <button onClick={download} disabled={busy}>
            <Download size={18} />
            {busy ? "Tworzę PDF…" : "Pobierz PDF"}
          </button>
        </div>
        {sharing && (
          <div className={styles.share}>
            <label htmlFor="variant-url">Link do Twojej konfiguracji</label>
            <div>
              <input
                id="variant-url"
                readOnly
                value={url.href}
                onClick={(e) => e.currentTarget.select()}
              />
              <button onClick={copy} aria-live="polite">
                {copied ? <Check size={16} /> : <Copy size={16} />}
                {copied ? "Skopiowano" : "Kopiuj link"}
              </button>
            </div>
            <p>
              {["localhost", "127.0.0.1"].includes(url.hostname)
                ? "Link lokalny działa na tym komputerze. Poza nim możesz udostępnić PDF."
                : "Link zawiera tylko model i wybrane opcje."}
            </p>
          </div>
        )}
        {error && <p role="alert">{error}</p>}
        {groups.map(({ title, rows }, i) => (
          <button
            key={title}
            className={styles.review}
            aria-label={"Edytuj – " + title}
            onClick={() => dismiss(() => edit(i))}
          >
            <span>
              <b>{title}</b>
              {rows.join("\n") || "Bez dodatków"}
            </span>
            <Pencil size={16} />
          </button>
        ))}
        <p>
          Wizualizacja AI jest poglądowa. Doradca potwierdzi dostępność
          materiałów i koszt zmian.
        </p>
        <a href={"/" + house.slug + "-0.pdf"} target="_blank" rel="noopener">
          Karta techniczna domu <ArrowUpRight size={16} />
        </a>
      </div>
      <div className={styles.actions}>
        <div>
          <span>Cena bazowa brutto</span>
          <strong>{house.price} zł</strong>
        </div>
        <button onClick={() => dismiss(() => ask(shot))}>
          Zapytaj o wycenę <ArrowRight size={19} />
        </button>
      </div>
    </dialog>
  );
}

function VariantEmail({
  live,
  link,
  house,
  code,
}: {
  live: boolean;
  link: string;
  house: House;
  code: string;
}) {
  const [status, setStatus] = useState<"idle" | "pending" | "sent" | "partial">(
    "idle",
  );
  const [error, setError] = useState("");
  if (!live) {
    const subject = "Moja konfiguracja " + house.name + " | Prenovi";
    return (
      <div className={styles.emailPanel}>
        <p>
          Otwórz wiadomość z linkiem do projektu. Wpisz swój adres w polu „Do” i
          wyślij ją do siebie.
        </p>
        <a
          href={
            "mailto:?subject=" +
            encodeURIComponent(subject) +
            "&body=" +
            encodeURIComponent(house.name + " · " + house.area + " m²\n" + link)
          }
        >
          Otwórz w poczcie <ArrowUpRight size={16} />
        </a>
        {["localhost", "127.0.0.1"].includes(new URL(link).hostname) && (
          <small>Link lokalny działa tylko na tym komputerze.</small>
        )}
      </div>
    );
  }
  if (status === "sent" || status === "partial")
    return (
      <div role="status" className={styles.emailPanel}>
        <p>
          Sprawdź skrzynkę. Wysłaliśmy link do Twojej konfiguracji {house.name}.
        </p>
        {status === "partial" && <p>Nie udało się zapisać zgody na oferty.</p>}
      </div>
    );
  return (
    <form
      className={styles.emailPanel}
      onSubmit={async (e) => {
        e.preventDefault();
        if (status === "pending") return;
        const data = new FormData(e.currentTarget);
        setError("");
        setStatus("pending");
        try {
          const response = await fetch("/api/mail/", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              kind: "variant",
              slug: house.slug,
              code,
              email: data.get("email"),
              mailing: data.has("mailing"),
            }),
          });
          const result = await response.json();
          if (!response.ok || !result.sent) {
            setError(
              response.status === 429
                ? "Odczekaj 10 minut przed kolejną wysyłką."
                : "Nie udało się wysłać wiadomości. Sprawdź adres lub skopiuj link.",
            );
            setStatus("idle");
            return;
          }
          setStatus(result.optInFailed ? "partial" : "sent");
        } catch {
          setError(
            "Nie udało się potwierdzić wysyłki. Sprawdź pocztę lub skopiuj link.",
          );
          setStatus("idle");
        }
      }}
    >
      <p>Wróć do tego wariantu w dowolnej chwili. Wystarczy Twój e-mail.</p>
      <label htmlFor="save-email">Adres e-mail</label>
      <div>
        <input
          id="save-email"
          name="email"
          type="email"
          autoComplete="email"
          maxLength={254}
          required
          disabled={status === "pending"}
        />
        <button type="submit" disabled={status === "pending"}>
          {status === "pending" ? "Wysyłam…" : "Wyślij link"}
        </button>
      </div>
      <label>
        <input type="checkbox" name="mailing" disabled={status === "pending"} />{" "}
        Chcę otrzymywać oferty Prenovi e-mailem (opcjonalnie).
      </label>
      <a href="/polityka-prywatnosci/" target="_blank" rel="noopener">
        Polityka prywatności
      </a>
      {error && <p role="alert">{error}</p>}
    </form>
  );
}
