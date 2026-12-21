import { FileText } from "lucide-react";
import Report from "./Report";
import styles from "./report.module.css";

export const metadata = { title: "Zgłoszenie usterki" };

export default function Repairs() {
  return (
    <section className="mint">
      <div className={`space wrap ${styles.grid}`}>
        <div>
          <div className="eyebrow">Obsługa po odbiorze</div>
          <h1>Zgłoś usterkę</h1>
          <p>
            Opisz problem i podaj dane domu. Przygotujemy wiadomość do biura
            Prenovi wraz z wybranymi załącznikami.
          </p>
          <p>
            Formularz działa lokalnie. Wiadomość wyślesz samodzielnie na{" "}
            <a href="mailto:biuro@prenovi.pl">biuro@prenovi.pl</a>.
          </p>
          <a
            href="/usterki-0.pdf"
            className="sub"
            target="_blank"
            rel="noopener"
          >
            <FileText size={18} /> Pobierz pusty formularz PDF
          </a>
        </div>
        <Report />
      </div>
    </section>
  );
}
