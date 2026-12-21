"use client";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Pause, Play } from "lucide-react";
import Link from "next/link";
import { Pic } from "./ui";
import css from "./Journal.module.css";

type Feature = {
  href: string;
  title: string;
  image: string;
  date: string;
  minutes: number;
};
export function BlogSlider({ items }: { items: Feature[] }) {
  const [active, select] = useState(0);
  const [paused, pause] = useState(true);
  const [hover, hovering] = useState(false);
  const start = useRef<number | null>(null);
  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => pause(media.matches);
    sync();
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);
  useEffect(() => {
    if (paused || hover) return;
    const timer = setInterval(() => {
      if (!document.hidden) select((i) => (i + 1) % items.length);
    }, 7500);
    return () => clearInterval(timer);
  }, [paused, hover, items.length]);
  function advance(n: number) {
    pause(true);
    select((active + n + items.length) % items.length);
  }
  const post = items[active];
  return (
    <section
      className={css.slider}
      aria-roledescription="karuzela"
      aria-label="Polecane artykuły"
      onMouseEnter={() => hovering(true)}
      onMouseLeave={() => hovering(false)}
      onFocus={(e) => {
        if (e.target.matches(":focus-visible")) pause(true);
      }}
      onTouchStart={(e) => {
        start.current = e.touches[0].clientX;
      }}
      onTouchEnd={(e) => {
        if (start.current === null) return;
        const d = e.changedTouches[0].clientX - start.current;
        if (Math.abs(d) > 55) advance(d < 0 ? 1 : -1);
        start.current = null;
      }}
    >
      <div className={css.visual}>
        {items.map((v, i) => (
          <div key={v.href} aria-hidden="true" data-current={i === active}>
            <Pic
              id={v.image}
              priority={i === 0}
              sizes="(max-width:760px) 100vw,55vw"
            />
          </div>
        ))}
      </div>
      <div className={css.feature}>
        <h1 className="eyebrow">Blog Prenovi</h1>
        <div aria-live={paused ? "polite" : "off"}>
          <h2>{post.title}</h2>
          <p>
            {post.date} · {post.minutes} min czytania
          </p>
        </div>
        <Link className="btn" href={post.href}>
          Czytaj artykuł <ArrowRight size={18} />
        </Link>
        <div className={css.nav}>
          <button onClick={() => advance(-1)} aria-label="Poprzedni artykuł">
            <ArrowLeft size={18} />
          </button>
          <button onClick={() => advance(1)} aria-label="Następny artykuł">
            <ArrowRight size={18} />
          </button>
          <div className={css.marks}>
            {items.map((v, i) => (
              <button
                key={v.href}
                aria-label={v.title}
                aria-current={i === active}
                onClick={() => advance(i - active)}
              />
            ))}
          </div>
          <button
            aria-label={paused ? "Wznów przewijanie" : "Zatrzymaj przewijanie"}
            onClick={() => pause(!paused)}
          >
            {paused ? <Play size={16} /> : <Pause size={16} />}
          </button>
        </div>
      </div>
    </section>
  );
}

export function ReadingProgress() {
  const bar = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = bar.current!,
      article = el.closest("article")!;
    function sync() {
      const remaining = article.getBoundingClientRect().bottom - innerHeight;
      const percent = Math.max(
        0,
        Math.min(
          1,
          1 - remaining / Math.max(1, article.offsetHeight - innerHeight),
        ),
      );
      el.style.transform = "scaleX(" + percent + ")";
    }
    sync();
    window.addEventListener("scroll", sync, { passive: true });
    const ro = new ResizeObserver(sync);
    ro.observe(article);
    window.addEventListener("resize", sync);
    return () => {
      window.removeEventListener("resize", sync);
      window.removeEventListener("scroll", sync);
      ro.disconnect();
    };
  }, []);
  return <div ref={bar} className={css.progress} aria-hidden="true" />;
}
