"use client";

import Image from "next/image";
import {
  ArrowRight,
  Check,
  Phone,
  ChevronDown,
  X,
  Download,
} from "lucide-react";
import { useState, useEffect, useRef } from "react";
import { houses } from "../data";
import ContactFields from "../ContactFields";
import css from "./Campaign.module.css";

export default function Campaign({ live }: { live: boolean }) {
  const picker = useRef<HTMLDialogElement>(null);
  const pdf = useRef<HTMLAnchorElement>(null);
  const [active, select] = useState(0);
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  const [summary, preview] = useState<FormData | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const house = houses[active];
  return (
    <section className={css.page}>
      <div className={css.scene} data-model={house.slug}>
        <Image
          key={house.slug}
          src={"/" + house.pics[0] + ".webp"}
          alt={house.name}
          fill
          priority
          quality={88}
          sizes="(max-width: 860px) 100vw, 66vw"
        />
        <div className={css.brand}>
          <Image src="/logo.svg" width={178} height={28} alt="Prenovi" />
          <a href="tel:+48795700707">
            <Phone size={17} />
            795 700 707
          </a>
        </div>
        <div className={css.copy}>
          <h1>
            Dom w 4 miesiące<span>.</span>
          </h1>
          <p>
            Od wejścia ekipy na przygotowaną działkę do stanu deweloperskiego.
          </p>
          <div className={css.fact} aria-live="polite">
            <div>
              <strong>{house.name}</strong>
              <span>
                {house.type} · {house.area} m² · {house.bedrooms} sypialnie
              </span>
            </div>
            <strong>{house.price} zł</strong>
          </div>
        </div>
      </div>
      <div className={css.side}>
        <form
          hidden={!!summary}
          onSubmit={async (e) => {
            e.preventDefault();
            if (pending) return;
            const fields = new FormData(e.currentTarget);
            if (live) {
              setPending(true);
              setError("");
              try {
                const response = await fetch("/api/mail/", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    kind: "plans",
                    slug: house.slug,
                    page: location.pathname,
                    name: fields.get("given-name"),
                    email: fields.get("email"),
                    phone: fields.get("tel"),
                    mailing: fields.has("mailing"),
                    calls: fields.has("calls"),
                  }),
                });
                if (!response.ok || !(await response.json()).sent) {
                  setError(
                    response.status === 429
                      ? "Spróbuj ponownie za 10 minut."
                      : response.status === 400
                        ? "Sprawdź imię i dane kontaktowe."
                        : "Nie udało się przesłać zgłoszenia. Spróbuj ponownie.",
                  );
                  return;
                }
              } catch {
                setError(
                  "Nie udało się potwierdzić zgłoszenia. Sprawdź połączenie.",
                );
                return;
              } finally {
                setPending(false);
              }
            }
            preview(fields);
            pdf.current?.click();
          }}
        >
          <h2>Odbierz rzuty domu</h2>
          <p>
            Wybierz projekt i podaj dane kontaktowe. Od razu pobierzesz PDF z
            rzutami, metrażami i opisem technicznym.
          </p>
          <button
            type="button"
            className={css.pick}
            disabled={pending}
            aria-haspopup="dialog"
            onClick={() => picker.current?.showModal()}
          >
            <Image
              src={"/" + house.pics[0] + ".webp"}
              alt=""
              width={106}
              height={72}
            />
            <span>
              {house.name}
              <small>
                {house.type} · {house.area} m²
              </small>
            </span>
            <span>
              Zmień <ChevronDown size={16} />
            </span>
          </button>
          <ContactFields />
          <div className={css.permissions}>
            <span>Chcę też otrzymywać oferty Prenovi</span>
            <label>
              <input type="checkbox" name="mailing" />
              E-mail
            </label>
            <label>
              <input type="checkbox" name="calls" />
              Telefon
            </label>
          </div>
          {error && <p role="alert">{error}</p>}
          <button
            className={css.submit}
            type="submit"
            disabled={!ready || pending}
          >
            {pending ? "Wysyłam…" : "Odbierz rzuty w PDF"}
            <Download size={20} />
          </button>
          <small>
            {live
              ? "Dane otrzyma Prenovi w związku z prośbą o rzuty."
              : "Demo · Dane pozostają w przeglądarce."}{" "}
            <a href="/polityka-prywatnosci/" target="_blank" rel="noopener">
              Polityka prywatności
            </a>
          </small>
        </form>
        <div role="status" className={css.summary} hidden={!summary}>
          <h2>{"Rzuty " + house.name}</h2>
          <p>
            Jeśli pobieranie nie rozpoczęło się automatycznie, użyj przycisku
            poniżej.
          </p>
          <a
            ref={pdf}
            className={css.submit}
            href={"/" + house.slug + "-0.pdf"}
            download={"Prenovi-" + house.name.replace(" ", "-") + "-rzuty.pdf"}
          >
            Pobierz PDF <Download size={19} />
          </a>
          <a href={"/" + house.slug + "/#rzuty"}>
            Obejrzyj rzuty na stronie <ArrowRight size={16} />
          </a>
          {summary && !live && (
            <details>
              <summary>Podgląd zgłoszenia</summary>
              <p>
                {String(summary.get("given-name"))}
                <br />
                {String(summary.get("email"))}
                <br />
                {String(summary.get("tel"))}
              </p>
              <p>
                Oferty Prenovi ·{" "}
                {[
                  summary.has("mailing") && "E-mail",
                  summary.has("calls") && "Telefon",
                ]
                  .filter(Boolean)
                  .join(", ") || "bez zgód marketingowych"}
              </p>
              <p>Demo. Zgłoszenie nie zostało wysłane.</p>
            </details>
          )}
          <button onClick={() => preview(null)}>Wróć do formularza</button>
        </div>

        <dialog
          ref={picker}
          className={css.dialog}
          aria-labelledby="pick-title"
          onClick={(e) => {
            if (e.target === picker.current) picker.current.close();
          }}
        >
          <div className={css.heading}>
            <h2 id="pick-title">Wybierz dom</h2>
            <button
              type="button"
              aria-label="Zamknij wybór domu"
              onClick={() => picker.current?.close()}
            >
              <X size={20} />
            </button>
          </div>
          <div className={css.models}>
            {houses.map((m, i) => (
              <button
                type="button"
                key={m.slug}
                onClick={() => {
                  select(i);
                  picker.current?.close();
                }}
                aria-pressed={i === active}
              >
                <Image
                  src={"/" + m.pics[0] + ".webp"}
                  alt=""
                  width={120}
                  height={80}
                />
                <span>
                  {m.name}
                  <small>
                    {m.type} · {m.area} m²
                  </small>
                  <small>{m.price} zł</small>
                </span>
                <i>{i === active && <Check size={15} strokeWidth={2.5} />}</i>
              </button>
            ))}
          </div>
        </dialog>
      </div>
    </section>
  );
}
