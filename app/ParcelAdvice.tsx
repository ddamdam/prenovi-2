"use client";
import { useRef, useState, useEffect } from "react";
import { ArrowRight, MapPin, Mail, Pencil, CircleCheck } from "lucide-react";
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
  const [verified, setVerified] = useState<XY[]>();
  const demo = !guide && !!frame;
  const complete = demo && verified === rect;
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
    <div className={css.advice} data-plot={demo}>
      <div className="eyebrow">
        {complete
          ? "Wersja demonstracyjna"
          : contact
            ? "Podgląd wiadomości"
            : "Bezpłatna konsultacja"}
      </div>
      <h2 ref={heading} tabIndex={-1}>
        {complete
          ? "Zgłoszenie jest gotowe"
          : demo
            ? "Czy ten dom pasuje do Twojej działki?"
            : contact
              ? "Sprawdź wiadomość"
              : model
                ? "Sprawdź ustawienie z doradcą"
                : parcel
                  ? "Zapytaj o tę działkę"
                  : "Porozmawiajmy o działce"}
      </h2>
      {demo && !complete && (
        <p className={css.intro}>
          Doradca sprawdzi odległości od granic i podpowie, jak ustawić dom
          względem wjazdu i ogrodu.
        </p>
      )}
      <form
        hidden={!!contact || complete}
        onSubmit={(e) => {
          e.preventDefault();
          if (demo) {
            setVerified(rect);
            requestAnimationFrame(() => heading.current?.focus());
            return;
          }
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
        {demo && (
          <fieldset className={css.consents}>
            <legend>
              Chcę otrzymywać oferty Prenovi <small>(opcjonalnie)</small>
            </legend>
            <label>
              <input type="checkbox" name="offers-phone" /> Telefonicznie
            </label>
            <label>
              <input type="checkbox" name="offers-email" /> E-mailem
            </label>
          </fieldset>
        )}
        <button type="submit" disabled={!ready} className={css.action}>
          {demo ? "Poproś o bezpłatną weryfikację" : "Podgląd wiadomości"}{" "}
          <ArrowRight size={18} />
        </button>
        <p>
          {demo
            ? "Demo · Dane pozostają w tej przeglądarce."
            : "Wysyłkę potwierdzisz w swojej poczcie."}
          {guide && " Tam możesz też dołączyć plan działki."}{" "}
          <a href="/polityka-prywatnosci/" target="_blank" rel="noopener">
            {demo ? "Polityka prywatności" : "Prywatność"}
          </a>
        </p>
      </form>
      {complete && (
        <>
          <div className={css.summary} role="status">
            <CircleCheck size={24} />
            <div>
              <b>
                {model?.name} · Działka {parcel?.no}
              </b>
              <span>
                {parcel?.town} · {parcel?.id}
              </span>
            </div>
          </div>
          <p>
            Formularz wypełniono poprawnie. W tej wersji dane nie zostały
            wysłane do doradcy.
          </p>
          <button
            type="button"
            className={css.edit}
            onClick={() => {
              setVerified(undefined);
              requestAnimationFrame(() => heading.current?.focus());
            }}
          >
            <Pencil size={15} /> Edytuj dane
          </button>
        </>
      )}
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
