import "./globals.css";
import { PlotProvider } from "./PlotSelection";
import { Header } from "./ui";
import { nav } from "./data";
import { Instagram, Linkedin } from "lucide-react";
import Link from "next/link";
import Image from "next/image";
export const metadata = {
  title: { default: "Prenovi", template: "%s | Prenovi" },
  robots: { index: false, follow: false },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pl" data-scroll-behavior="smooth">
      <body>
        <Header />
        <main>
          <PlotProvider>{children}</PlotProvider>
        </main>
        <footer>
          <div className="wrap">
            <div className="foot">
              <div>
                <Link href="/">
                  <Image
                    src="/logo.svg"
                    width={146}
                    height={24}
                    alt="Prenovi"
                  />
                </Link>
                <p>
                  Prenovi sp. z o.o.
                  <br />
                  Cieślewskich 53
                  <br />
                  03-017 Warszawa
                </p>
                <a href="tel:+48795700707">+48 795 700 707</a>
                <a href="mailto:sprzedaz@prenovi.pl">sprzedaz@prenovi.pl</a>
                <div className="footerSocials">
                  <a
                    href="https://www.instagram.com/prenovi.pl/"
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Prenovi na Instagramie (nowa karta)"
                  >
                    <Instagram size={20} aria-hidden="true" />
                  </a>
                  <a
                    href="https://www.linkedin.com/company/prenovi-domy-prefabrykowane/posts/?feedView=all"
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Prenovi na LinkedIn (nowa karta)"
                  >
                    <Linkedin size={20} aria-hidden="true" />
                  </a>
                </div>
              </div>
              {nav.map((n) => (
                <div key={n.title}>
                  <strong>{n.title}</strong>
                  {n.links.map(([l, s]) => (
                    <Link key={s} href={"/" + s + "/"}>
                      {l}
                    </Link>
                  ))}
                </div>
              ))}
            </div>
            <div className="legal">
              <span>© 2026 Prenovi</span>
              <Link href="/polityka-prywatnosci/">Polityka prywatności</Link>
              <Link href="/polityka-cookies/">Polityka cookies</Link>
              <Link href="/usterki/">Zgłaszanie usterek</Link>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
