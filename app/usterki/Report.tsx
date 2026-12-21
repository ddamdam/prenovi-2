"use client";

import { useRef, useState, type FormEvent } from "react";
import { ArrowLeft, ArrowRight, Download, Printer } from "lucide-react";
import { houses } from "../data";
import styles from "./report.module.css";

const categories = [
  "Ogólnobudowlana",
  "Stolarka okienna",
  "Drzwi zewnętrzne",
  "Instalacje sanitarne",
  "Instalacje elektryczne",
  "Instalacja wentylacyjna",
  "Inne",
];
const types = ["image/jpeg", "image/png", "application/pdf"];

function encoded(text: string) {
  return btoa(
    Array.from(new TextEncoder().encode(text), (byte) =>
      String.fromCharCode(byte),
    ).join(""),
  );
}
function wrap(text: string) {
  return text.match(/.{1,76}/g)?.join("\r\n") || "";
}
async function draft(body: string, files: File[]) {
  const boundary = "prenovi-" + crypto.randomUUID();
  const lines = [
    "X-Unsent: 1",
    "To: biuro@prenovi.pl",
    "Subject: =?UTF-8?B?" + encoded("Zgłoszenie usterki – Prenovi") + "?=",
    "MIME-Version: 1.0",
    'Content-Type: multipart/mixed; boundary="' + boundary + '"',
    "",
    "--" + boundary,
    "Content-Type: text/plain; charset=UTF-8",
    "Content-Transfer-Encoding: base64",
    "",
    wrap(encoded(body)),
  ];
  for (const file of files) {
    const data = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result).split(",")[1]);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
    const name = encodeURIComponent(file.name).replaceAll("'", "%27");
    lines.push(
      "--" + boundary,
      "Content-Type: " + file.type,
      "Content-Disposition: attachment; filename*=UTF-8''" + name,
      "Content-Transfer-Encoding: base64",
      "",
      wrap(data),
    );
  }
  lines.push("--" + boundary + "--", "");
  const url = URL.createObjectURL(
    new Blob([lines.join("\r\n")], { type: "message/rfc822" }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = "Prenovi-usterka.eml";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}

export default function Report() {
  const [step, setStep] = useState(1);
  const [rows, setRows] = useState<string[][]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const files = useRef<HTMLInputElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  function go(next: number) {
    setStep(next);
    setError(false);
    requestAnimationFrame(() => {
      panel.current?.focus({ preventScroll: true });
      panel.current?.scrollIntoView({ block: "start", behavior: "instant" });
    });
  }
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (step === 1) return go(2);
    const data = new FormData(e.currentTarget);
    const names = Array.from(files.current?.files || [], (f) => f.name);
    if (names.length) data.set("Załączniki", names.join(", "));
    setRows(Array.from(data, ([key, value]) => [key, String(value).trim()]));
    go(3);
  }
  async function download() {
    setBusy(true);
    setError(false);
    try {
      await draft(
        rows.map(([k, v]) => k + " – " + v).join("\r\n"),
        Array.from(files.current?.files || []),
      );
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div
      ref={panel}
      tabIndex={-1}
      className={styles.panel}
      role="group"
      aria-label={step === 3 ? "Podgląd zgłoszenia" : "Krok " + step + " z 2"}
    >
      <form hidden={step === 3} onSubmit={submit}>
        <div className={styles.steps}>
          <span aria-current={step === 1 ? "step" : undefined}>1. Usterka</span>
          <span aria-current={step === 2 ? "step" : undefined}>
            2. Dane kontaktowe
          </span>
        </div>
        <fieldset hidden={step !== 1}>
          <label>
            Kategoria
            <select name="Kategoria" required defaultValue="">
              <option value="">Wybierz kategorię</option>
              {categories.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
          <label>
            Data wystąpienia usterki
            <input
              type="date"
              name="Data wystąpienia"
              required
              onFocus={(e) => {
                const today = new Date();
                e.currentTarget.max = new Date(
                  today.getTime() - today.getTimezoneOffset() * 60000,
                )
                  .toISOString()
                  .slice(0, 10);
              }}
            />
          </label>
          <label>
            Temat
            <input
              name="Temat"
              required
              pattern=".*\S.*"
              maxLength={120}
              placeholder="np. Nieszczelne okno w salonie"
            />
          </label>
          <label>
            Opis usterki
            <textarea
              name="Opis"
              required
              rows={4}
              maxLength={4000}
              placeholder="Gdzie występuje problem i w jakich sytuacjach?"
              onChange={(e) =>
                e.target.setCustomValidity(
                  e.target.value.trim() ? "" : "Opisz usterkę.",
                )
              }
            />
          </label>
          <label>
            Zdjęcia lub dokumenty <small>opcjonalnie</small>
            <input
              type="file"
              ref={files}
              multiple
              accept="image/jpeg,image/png,application/pdf"
              onChange={(e) => {
                const list = Array.from(e.target.files || []);
                e.target.setCustomValidity(
                  list.some((f) => !types.includes(f.type))
                    ? "Wybierz pliki JPG, PNG lub PDF."
                    : list.reduce((sum, f) => sum + f.size, 0) >
                        10 * 1024 * 1024
                      ? "Zmniejsz łączny rozmiar plików do 10 MB."
                      : "",
                );
              }}
            />
            <small>JPG, PNG lub PDF, łącznie do 10 MB</small>
          </label>
        </fieldset>
        <fieldset hidden={step !== 2} disabled={step !== 2}>
          <label>
            Adres domu
            <input
              name="Adres domu"
              autoComplete="street-address"
              required
              maxLength={200}
              pattern=".*\S.*"
            />
          </label>
          <label>
            Model lub typ domu
            <input
              required
              name="Model domu"
              list="models"
              pattern=".*\S.*"
              maxLength={90}
              placeholder="np. MASTER 113"
            />
          </label>
          <datalist id="models">
            {houses.map((h) => (
              <option key={h.slug} value={h.name} />
            ))}
          </datalist>
          <div className="fields">
            <label>
              Imię
              <input
                name="Imię"
                autoComplete="given-name"
                pattern=".*\S.*"
                maxLength={80}
                required
              />
            </label>
            <label>
              Nazwisko
              <input
                name="Nazwisko"
                autoComplete="family-name"
                pattern=".*\S.*"
                maxLength={100}
                required
              />
            </label>
          </div>
          <label>
            Numer telefonu
            <input
              name="Telefon"
              type="tel"
              autoComplete="tel"
              required
              pattern="(?:[+]48 ?)?(?:[0-9] ?){9}"
              title="Wpisz 9 cyfr, np. 500 123 456. Możesz dodać +48."
            />
          </label>
          <label>
            Adres e-mail
            <input
              name="E-mail"
              type="email"
              autoComplete="email"
              required
              maxLength={254}
            />
          </label>
        </fieldset>
        <div className={styles.actions}>
          {step === 2 && (
            <button type="button" className="sub" onClick={() => go(1)}>
              <ArrowLeft size={17} /> Wstecz
            </button>
          )}
          <button className="btn dark" type="submit">
            {step === 1 ? "Dalej" : "Podgląd zgłoszenia"}
            <ArrowRight size={17} />
          </button>
        </div>
      </form>
      {step === 3 && (
        <div className={styles.review}>
          <h2>Zgłoszenie usterki</h2>
          <dl>
            {rows.map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
          <p>
            Otwórz pobrany szkic w programie pocztowym i wyślij go na
            biuro@prenovi.pl. Jeśli korzystasz z poczty w przeglądarce, zapisz
            zgłoszenie jako PDF i dodaj pliki osobno.
          </p>
          <div className={styles.actions}>
            <button className="btn dark" disabled={busy} onClick={download}>
              <Download size={18} />
              {busy ? "Przygotowuję…" : "Pobierz szkic e-mail (.eml)"}
            </button>
            <button className="sub" onClick={() => window.print()}>
              <Printer size={18} />
              Drukuj lub zapisz PDF
            </button>
            <button className="sub" onClick={() => go(2)}>
              <ArrowLeft size={17} />
              Wróć do edycji
            </button>
          </div>
          {error && (
            <p role="alert">
              Nie udało się przygotować szkicu. Zapisz zgłoszenie jako PDF.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
