"use client";
import { useRef, useState, useEffect } from "react";
import { ArrowRight, MapPin, Mail, Pencil } from "lucide-react";
import ContactFields from "./ContactFields";
import type { Parcel, XY } from "./plotGeometry";
import type { House } from "./data";
import { plotFrame } from "./plotRoof";
import css from "./ParcelAdvice.module.css";

export default function ParcelAdvice({
  parcel,
  model,
  rect,
  guide = false,
  onClear,
}: {
  parcel?: Parcel;
  model?: House;
  rect?: XY[];
  guide?: boolean;
  onClear?: () => void;
}) {
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  const [contact, review] = useState("");
  const [location, locate] = useState("");
  const heading = useRef<HTMLHeadingElement>(null);
  const title =
    parcel || location.trim()
      ? "Sprawdzenie działki"
      : "Pomoc w wyborze działki";
  const frame = model && rect ? plotFrame(rect, model.slug) : null;
  const body = [
    "Dzień dobry,",
    parcel || location.trim()
      ? "Proszę o sprawdzenie, czy " +
        (model
          ? "dom " + model.name + " w wybranym ustawieniu"
          : "dom Prenovi") +
        " zmieści się na działce."
      : "Proszę o pomoc w znalezieniu działki pod dom.",
    parcel
      ? [parcel.id, parcel.town, parcel.region].join(" · ")
      : location.trim(),
    frame &&
      "Środek modelu (EPSG:2180, E, N): " +
        frame.center.map((v) => v.toFixed(2)).join(", ") +
        " m. Kąt osi poziomej modelu względem wschodu (w lewo): " +
        ((frame.angle * 180) / Math.PI).toFixed(1) +
        "°.",
    "",
    "Proszę o kontakt.",
    contact,
  ]
    .filter((line) => typeof line === "string")
    .join("\r\n");
  function change(next: string) {
    review(next);
    requestAnimationFrame(() => heading.current?.focus());
  }
  return (
    <div className={css.advice}>
      <div className="eyebrow">
        {contact ? "Podgląd wiadomości" : "Bezpłatna konsultacja"}
      </div>
      <h2 ref={heading} tabIndex={-1}>
        {contact
          ? "Sprawdź wiadomość"
          : model
            ? "Sprawdź ustawienie z doradcą"
            : parcel
              ? "Zapytaj o tę działkę"
              : "Porozmawiajmy o działce"}
      </h2>
      <form
        hidden={!!contact}
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          change(
            ["given-name", "email", "tel"]
              .map((k) => String(f.get(k)).trim())
              .join("\r\n"),
          );
        }}
      >
        {parcel ? (
          <div className={css.summary}>
            <MapPin size={19} />
            <div>
              <b>
                {model ? model.name + " · " : ""}Działka {parcel.no}
              </b>
              <span>
                {parcel.town} · {parcel.id}
              </span>
            </div>
            {guide && (
              <button type="button" onClick={onClear}>
                Usuń
              </button>
            )}
          </div>
        ) : (
          <label>
            Adres lub numer działki i miejscowość <small>(opcjonalnie)</small>
            <input
              value={location}
              onChange={(e) => locate(e.target.value)}
              maxLength={120}
              placeholder="Możesz też dopiero szukać działki"
            />
          </label>
        )}
        {guide && (
          <a className={css.map} href="#mapa">
            <MapPin size={16} />
            {parcel ? "Zmień działkę na mapie" : "Wybierz działkę na mapie"}
          </a>
        )}
        <ContactFields />
        <button type="submit" disabled={!ready} className={css.action}>
          Podgląd wiadomości <ArrowRight size={18} />
        </button>
        <p>
          Wysyłkę potwierdzisz w swojej poczcie.
          {guide && " Tam możesz też dołączyć plan działki."}{" "}
          <a href="/polityka-prywatnosci/" target="_blank" rel="noopener">
            Prywatność
          </a>
        </p>
      </form>
      {contact && (
        <>
          <div className={css.body}>{body}</div>
          <a
            className={css.action}
            href={
              "mailto:sprzedaz@prenovi.pl?subject=" +
              encodeURIComponent(title) +
              "&body=" +
              encodeURIComponent(body)
            }
          >
            <Mail size={18} />
            Otwórz w poczcie
          </a>
          <button type="button" className={css.edit} onClick={() => change("")}>
            <Pencil size={15} /> Edytuj dane
          </button>
          <p>Możesz też skopiować treść i wysłać ją na sprzedaz@prenovi.pl.</p>
        </>
      )}
    </div>
  );
}
