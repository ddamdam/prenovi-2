import Link from "next/link";
import { ArrowLeft, ArrowRight, Clock3, ChevronDown } from "lucide-react";
import { Pic } from "./ui";
import { ReadingProgress } from "./BlogSlider";
import css from "./Journal.module.css";

// Heading indices in the imported articles. Questions in introductions and
// individual items of a list are paragraphs, regardless of their length.
const headings: Record<string, number[]> = {
  blog0: [3, 8, 14, 21],
  blog1: [3, 7, 11, 16],
  blog2: [6, 9, 12, 25, 28, 32, 35, 41, 48],
  blog3: [1, 5, 8, 11, 16],
  blog4: [4, 16, 21],
  blog5: [1, 5, 10, 14, 19, 25, 29],
  blog6: [1, 6, 9, 13, 17, 20, 22, 25],
  blog7: [1, 9, 14, 17, 20],
  blog8: [1, 5, 10, 18],
  blog9: [3, 8, 11, 14, 22],
  blog10: [2, 12, 14, 18, 22, 26, 28],
  blog11: [0, 12, 22, 24, 26, 28, 37],
  blog12: [2, 7, 12],
  blog13: [2, 4, 6, 9, 11],
  blog14: [3, 10, 17],
  blog15: [1, 8],
  blog16: [0, 8, 10, 12, 14, 16, 23],
  blog17: [0, 5, 10],
  blog18: [2, 8, 13, 18],
  blog19: [0, 9],
  blog20: [0, 3, 6, 12, 14, 19],
  blog21: [2, 9, 14, 21, 25, 31],
  blog22: [0, 6, 9],
  blog23: [3, 7, 15],
  blog24: [3, 7],
  blog25: [5, 17, 30, 33],
  blog26: [5, 9, 13, 17, 21, 25, 29, 33],
  blog27: [5, 9, 15],
  blog28: [5, 15, 25, 34],
  blog29: [5, 8, 11, 14, 18, 20, 22],
};
const lists: Record<string, Record<number, number>> = {
  blog2: { 2: 4, 14: 21, 37: 39, 43: 46 },
  blog10: { 5: 11 },
  blog11: { 3: 6, 14: 18, 31: 35, 40: 42 },
  blog21: { 4: 8, 11: 13, 16: 20 },
  blog25: { 7: 9, 11: 16, 23: 28 },
  blog28: { 9: 11, 13: 14, 19: 21, 23: 24, 29: 30, 32: 33 },
  blog29: { 16: 17 },
};
export function minutes(body: string[]) {
  return Math.ceil(body.join(" ").split(/\s+/).length / 210);
}
export default function BlogPost({
  entry,
}: {
  entry: { title: string; images: string[]; date: string; body: string[] };
}) {
  const { images, body, title, date } = entry;
  const id = images[0].split("-")[0];
  const sections = headings[id] ?? [];
  const links = (
    <ol>
      {sections.map((i) => (
        <li key={i}>
          <a href={"#sekcja-" + i}>{body[i]}</a>
        </li>
      ))}
    </ol>
  );
  const plot = id === "blog29" || id === "blog1";
  const from = /dowiesz się|czego się dowiesz/i.test(body[0])
    ? id === "blog26"
      ? 3
      : 4
    : 0;
  const blocks = [];
  for (let i = from; i < body.length; i++) {
    const text = body[i];
    if (!text || /^(default|DCIM.*\.jpg)$/i.test(text)) continue;
    const end = lists[id]?.[i];
    if (end) {
      blocks.push(
        <ul key={i}>
          {body.slice(i, end + 1).map((v, n) => (
            <li key={n}>{v}</li>
          ))}
        </ul>,
      );
      i = end;
      continue;
    }
    if (sections.includes(i))
      blocks.push(
        <h2 id={"sekcja-" + i} key={i}>
          {text}
        </h2>,
      );
    else if (/^(Zalety|Wady):$/.test(text))
      blocks.push(<h3 key={i}>{text.slice(0, -1)}</h3>);
    else
      blocks.push(
        <p key={i} className={i === from ? css.lead : undefined}>
          {text}
        </p>,
      );
  }
  return (
    <article>
      <ReadingProgress />
      <div className={css.top}>
        <div className={"wrap " + css.hero}>
          <div>
            <Link href="/blog/">
              <ArrowLeft size={17} />
              Blog Prenovi
            </Link>
            <h1>{title}</h1>
            <p>
              {date}
              <Clock3 size={16} /> {minutes(body)} min czytania
            </p>
          </div>
          <div className={css.cover}>
            <Pic id={images[0]} priority alt={title} />
          </div>
        </div>
      </div>
      <div className={"wrap " + css.reading}>
        {sections.length > 0 && (
          <aside className={css.toc}>
            <div>
              <strong>W artykule</strong>
              {links}
            </div>
            <details>
              <summary>
                Spis treści <ChevronDown size={18} />
              </summary>
              {links}
            </details>
          </aside>
        )}
        <div className={css.prose}>
          {blocks}
          <Link
            className="btn"
            href={plot ? "/zakup-dzialki/#mapa" : "/projekty/"}
          >
            {plot ? "Sprawdź swoją działkę" : "Zobacz domy i ceny"}
            <ArrowRight size={18} />
          </Link>
        </div>
      </div>
    </article>
  );
}
