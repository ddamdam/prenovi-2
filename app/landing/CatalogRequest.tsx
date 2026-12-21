"use client";
import { useState, useEffect } from "react";
import { Check, Mail, ArrowRight, BookOpen, Paperclip } from "lucide-react";
import Link from "next/link";
import ContactFields from "../ContactFields";
import CatalogPreview from "./CatalogPreview";
import css from "./CatalogPreview.module.css";

export default function CatalogRequest({ live }: { live: boolean }) {
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  const [to, setTo] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  return (
    <section className={css.page}>
      <CatalogPreview />
      <div className={css.side}>
        {!to ? (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (pending) return;
              const email = String(
                new FormData(e.currentTarget).get("email"),
              ).trim();
              setError("");
              if (!live) {
                setTo(email);
                return;
              }
              setPending(true);
              try {
                const res = await fetch("/api/katalog/", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ email }),
                });
                if (res.status === 429)
                  setError(
                    "Osiągnięto limit wysyłek. Sprawdź skrzynkę lub spróbuj ponownie za 10 minut.",
                  );
                else if (res.status === 400) setError("Sprawdź adres e-mail.");
                else if (!res.ok || !(await res.json()).sent) throw Error();
                else setTo(email);
              } catch {
                setError(
                  "Nie udało się potwierdzić wysyłki. Sprawdź skrzynkę i spróbuj ponownie.",
                );
              } finally {
                setPending(false);
              }
            }}
          >
            <div className="eyebrow">Bezpłatny katalog PDF</div>
            <h1>
              Porównaj 10 domów Prenovi<span>.</span>
            </h1>
            <ul>
              {[
                "Ceny domów w stanie deweloperskim",
                "15 układów z metrażem każdego pokoju",
                "Minimalne wymiary działki dla każdego domu",
              ].map((v) => (
                <li key={v}>
                  <Check size={18} />
                  {v}
                </li>
              ))}
            </ul>
            <ContactFields />
            <button
              type="submit"
              disabled={!ready || pending}
              className={css.send}
            >
              <Mail size={20} />
              {pending ? "Wysyłamy…" : "Wyślij katalog na e-mail"}
              <ArrowRight size={19} />
            </button>
            {error && <p role="alert">{error}</p>}
            <small>
              {live
                ? "Katalog otrzymasz w załączniku."
                : "Tryb demo · Zobaczysz podgląd wiadomości bez wysyłki."}{" "}
              <a href="/polityka-prywatnosci/" target="_blank" rel="noopener">
                Prywatność
              </a>
            </small>
          </form>
        ) : (
          <div className={css.receipt} role="status">
            <div className="eyebrow">
              {live ? "Wiadomość wysłana" : "Podgląd wiadomości"}
            </div>
            <h1>{live ? "Sprawdź skrzynkę" : "Twój katalog domów Prenovi"}</h1>
            <strong>{to}</strong>
            <p>
              {live
                ? "Jeśli po kilku minutach wiadomości wciąż nie ma, zajrzyj do spamu."
                : "W załączniku znajdziesz katalog STARTER i MASTER. Zacznij od tabeli na stronie 2, by porównać ceny i wymiary działek."}
            </p>
            <div>
              <Paperclip size={18} /> Katalog-Prenovi.pdf · 7,4 MB
            </div>
            {!live && <p>To podgląd. Wiadomość nie została wysłana.</p>}
            <Link className={css.send} href="/projekty/">
              <BookOpen size={18} />
              Zobacz domy na stronie
              <ArrowRight size={18} />
            </Link>
            <button onClick={() => setTo("")}>Zmień adres e-mail</button>
          </div>
        )}
      </div>
    </section>
  );
}
