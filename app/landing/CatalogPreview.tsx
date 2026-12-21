import { useState, useRef } from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight, Maximize2, Phone, X } from "lucide-react";
import css from "./CatalogPreview.module.css";

const pages = [
  [1, "Okładka"],
  [2, "Porównanie domów"],
  [5, "Rzuty MASTER 113"],
] as const;

export default function CatalogPreview() {
  const [index, show] = useState(0);
  const dialog = useRef<HTMLDialogElement>(null);
  const [number, title] = pages[index];
  const nav = (
    <div className={css.nav}>
      <button
        aria-label="Poprzednia strona podglądu"
        onClick={() => show((index + pages.length - 1) % pages.length)}
      >
        <ChevronLeft size={20} />
      </button>
      <span aria-live="polite">{title}</span>
      <button
        aria-label="Następna strona podglądu"
        onClick={() => show((index + 1) % pages.length)}
      >
        <ChevronRight size={20} />
      </button>
    </div>
  );
  return (
    <div className={css.studio}>
      <Image
        src="/prenovi-113-0.webp"
        fill
        priority
        sizes="(max-width:860px) 100vw,55vw"
        className={css.backdrop}
        alt=""
      />
      <div className={css.bar}>
        <a href="/">
          <Image src="/logo.svg" width={156} height={26} alt="Prenovi" />
        </a>
        <a href="tel:+48795700707">
          <Phone size={16} />
          795 700 707
        </a>
      </div>
      <div className={css.desk}>
        <button
          className={css.behind}
          aria-label="Pokaż kolejną stronę katalogu"
          onClick={() => show((index + 1) % pages.length)}
        >
          <Image
            src={"/katalog-" + pages[(index + 1) % pages.length][0] + ".webp"}
            alt=""
            width={1190}
            height={1684}
            sizes="30vw"
          />
        </button>
        <button
          className={css.book}
          onClick={() => dialog.current?.showModal()}
          aria-label="Powiększ podgląd katalogu"
        >
          <Image
            src={"/katalog-" + number + ".webp"}
            alt={title}
            width={1190}
            height={1684}
            unoptimized
            priority
          />
          <span>
            <Maximize2 size={18} />
          </span>
        </button>
      </div>
      <div className={css.controls}>
        {nav}
        <span>17 stron · 7,4 MB</span>
      </div>
      <dialog ref={dialog} className={css.zoom} aria-label="Podgląd katalogu">
        <div>
          {nav}
          <button
            aria-label="Zamknij podgląd"
            onClick={() => dialog.current?.close()}
          >
            <X size={20} />
          </button>
        </div>
        <Image
          src={"/katalog-" + number + ".webp"}
          alt={title}
          width={1190}
          height={1684}
          unoptimized
        />
      </dialog>
    </div>
  );
}
