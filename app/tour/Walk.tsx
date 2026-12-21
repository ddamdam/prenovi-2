"use client";
import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Plus,
  Minus,
  Map,
  Sofa,
  CookingPot,
  BedDouble,
  ShowerHead,
  Bath,
  DoorOpen,
  ShoppingBasket,
  WashingMachine,
  RotateCcw,
  Navigation,
  X,
} from "lucide-react";
import { rooms, roomHashes, planWidth, planDepth } from "./plan";
import css from "../EngineCompare.module.css";
import type { startTour, Marker } from "./renderer";

const padKeys = [
  ["arrowleft", "Obróć w lewo", ArrowLeft],
  ["arrowright", "Obróć w prawo", ArrowRight],
  ["arrowdown", "Oddal", Minus],
  ["arrowup", "Przybliż", Plus],
] as const;
const roomIcons = [
  Sofa,
  CookingPot,
  BedDouble,
  BedDouble,
  BedDouble,
  BedDouble,
  ShowerHead,
  Bath,
  DoorOpen,
  null,
  ShoppingBasket,
  WashingMachine,
];
function RoomIcon({ index, size = 22 }: { index: number; size?: number }) {
  if (index === 9)
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M2 3l6 4h8l6-4M2 21l6-5h8l6 5M8 7v9m8-9v9M3 19V8l2 1.3v9M21 19V8l-2 1.3v9" />
      </svg>
    );
  const Icon = roomIcons[index] ?? DoorOpen;
  return <Icon size={size} aria-hidden="true" strokeWidth={1.75} />;
}
const root = "/master-120/rooms/";

export default function Walk({
  overview,
  walk,
}: {
  overview: boolean;
  walk: () => void;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const api = useRef<ReturnType<typeof startTour> | null>(null);
  const [status, setStatus] = useState("Ładowanie wnętrza…");
  const [room, setRoom] = useState(() =>
    Math.max(0, roomHashes.indexOf(location.hash)),
  );
  const current = useRef(room);
  const list = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState(false);
  const [failed, setFailed] = useState(false);
  const [markers, setMarkers] = useState<Marker[]>([]);
  const bearing = useRef(0);
  const plan = useRef<HTMLDivElement>(null);
  const [hint, setHint] = useState<{ name: string; left: number } | null>(null);
  function showHint(button: HTMLButtonElement, name: string) {
    const strip = list.current;
    if (!strip) return;
    const rect = button.getBoundingClientRect();
    const center = rect.left + rect.width / 2;
    const safe = Math.max(86, Math.min(center, window.innerWidth - 86));
    setHint({ name, left: safe - strip.getBoundingClientRect().left });
  }
  const [mapHint, setMapHint] = useState("");
  const [points, setPoints] = useState<{ left: number; top: number }[]>([]);
  useEffect(() => {
    const jump = () => {
      const next = roomHashes.indexOf(location.hash);
      if (next >= 0 || location.hash === "#spacer") visit(Math.max(0, next));
    };
    window.addEventListener("hashchange", jump);
    return () => window.removeEventListener("hashchange", jump);
  }, []);
  useEffect(() => {
    if (overview || !location.hash.startsWith("#spacer")) return;
    const hash = room === 0 ? "#spacer" : roomHashes[room];
    if (hash !== location.hash)
      history.replaceState(
        history.state,
        "",
        location.pathname + location.search + hash,
      );
  }, [room, overview]);
  useEffect(() => {
    let cancelled = false;
    setMap(
      window.matchMedia("(min-width:1000px) and (min-height:640px)").matches,
    );
    import("./renderer")
      .then(({ startTour }) => {
        if (cancelled) return;
        api.current = startTour(
          ref.current!,
          (i) => {
            current.current = i;
            setRoom(i);
          },
          (i) => visit(i, true),
          (next, yaw) => {
            setMarkers(next);
            bearing.current = yaw;
            plan.current?.style.setProperty("--yaw", yaw + "rad");
          },
          setFailed,
          setPoints,
        );
        api.current.go(current.current);
        api.current.setOverview(overview);
        setStatus("");
      })
      .catch((e) => {
        console.error(e);
        if (!cancelled)
          setStatus(
            "Nie udało się uruchomić 3D. Sprawdź obsługę WebGL w przeglądarce.",
          );
      });
    return () => {
      cancelled = true;
      api.current?.dispose();
      api.current = null;
    };
  }, []);
  useEffect(() => {
    api.current?.setOverview(overview);
  }, [overview, status]);
  useEffect(() => {
    const el = list.current?.children[room] as HTMLElement;
    if (el) el.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [room, overview]);
  useEffect(() => {
    plan.current?.style.setProperty("--yaw", bearing.current + "rad");
    api.current?.mapVisible(map);
  }, [map, overview, status]);
  function visit(i: number, fromCanvas = false) {
    setHint(null);
    setMapHint("");
    if (window.innerWidth < 1000 || window.innerHeight < 640) setMap(false);
    if (current.current !== i) setMarkers([]);
    current.current = i;
    api.current?.go(i);
    if (fromCanvas && ref.current?.dataset.view === "plan") walk();
  }
  return (
    <>
      <div className={css.stage}>
        <canvas
          ref={ref}
          aria-label={
            overview
              ? "Obróć model lub wybierz pokój"
              : "Przeciągnij lub użyj strzałek, aby się rozejrzeć. Wybierz przejście do pokoju."
          }
        />
        {failed && (
          <div role="alert" className={css.failure}>
            {overview
              ? "Nie udało się wczytać rzutu."
              : "Nie udało się wczytać panoramy."}
            <button type="button" onClick={() => api.current?.retry()}>
              Spróbuj ponownie
            </button>
          </div>
        )}
        {status ? (
          <span className={css.status} role="status">
            {status}
          </span>
        ) : (
          <>
            {overview ? (
              <div
                className={css.roomPoints}
                role="group"
                aria-label="Pomieszczenia na rzucie"
              >
                {points.map((pos, i) => (
                  <button
                    type="button"
                    key={i}
                    style={pos}
                    aria-current={i === room ? "location" : undefined}
                    aria-label={rooms[i][0]}
                    onClick={() => visit(i, true)}
                  >
                    <span>{rooms[i][0]}</span>
                  </button>
                ))}
              </div>
            ) : (
              <>
                <div className={css.place} aria-live="polite">
                  <RoomIcon index={room} size={17} />
                  {rooms[room][0]}
                </div>
                {!failed &&
                  markers.map(({ to, left, top }) => (
                    <button
                      type="button"
                      className={css.destination}
                      key={to}
                      style={{ left, top }}
                      aria-label={"Przejdź do · " + rooms[to][0]}
                      onClick={() => visit(to)}
                    >
                      <RoomIcon index={to} />
                      <span>{rooms[to][0]}</span>
                    </button>
                  ))}
                <div className={css.tools}>
                  <button
                    type="button"
                    aria-label="Minimapa"
                    aria-expanded={map}
                    title="Minimapa"
                    onClick={() => setMap(!map)}
                  >
                    <Map size={19} />
                  </button>
                  <button
                    type="button"
                    aria-label="Przywróć widok"
                    title="Przywróć widok"
                    onClick={() => visit(room)}
                  >
                    <RotateCcw size={18} />
                  </button>
                </div>
                {map && (
                  <div
                    className={css.mini}
                    ref={plan}
                    role="group"
                    aria-label="Minimapa domu"
                  >
                    <button
                      type="button"
                      className={css.hideMap}
                      aria-label="Zamknij minimapę"
                      onClick={() => setMap(false)}
                    >
                      <X size={16} />
                    </button>
                    {mapHint && mapHint !== rooms[room][0] && (
                      <span className={css.mapName}>{mapHint}</span>
                    )}
                    <div className={css.mapDrawing}>
                      {rooms.map(([name, , , , , [l, t, r, b]], i) => (
                        <button
                          type="button"
                          key={name}
                          aria-label={name}
                          aria-current={room === i ? "location" : undefined}
                          className={css.pin}
                          style={{
                            left: (0.5 + (l - 1162) / planWidth) * 100 + "%",
                            top: (0.5 + (t - 806) / planDepth) * 100 + "%",
                            width: ((r - l) / planWidth) * 100 + "%",
                            height: ((b - t) / planDepth) * 100 + "%",
                          }}
                          onMouseEnter={() => setMapHint(name)}
                          onMouseLeave={() => setMapHint("")}
                          onFocus={() => setMapHint(name)}
                          onBlur={() => setMapHint("")}
                          onClick={() => visit(i)}
                        >
                          <span>
                            {room === i && (
                              <Navigation size={12} fill="currentColor" />
                            )}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
            {overview && !failed && (
              <div className={css.pad} data-map={overview}>
                {padKeys.map(([key, label, Icon]) => (
                  <button
                    type="button"
                    aria-label={label}
                    key={key}
                    onPointerDown={(e) => {
                      e.currentTarget.setPointerCapture(e.pointerId);
                      api.current?.press(key, true);
                    }}
                    onLostPointerCapture={() => api.current?.press(key, false)}
                    onClick={(e) => {
                      if (e.detail === 0) {
                        api.current?.press(key, true);
                        api.current?.press(key, false);
                      }
                    }}
                  >
                    <Icon size={20} />
                  </button>
                ))}
                <button
                  type="button"
                  aria-label="Przywróć widok"
                  title="Przywróć widok"
                  onClick={() => api.current?.resetPlan()}
                >
                  <RotateCcw size={18} />
                </button>
              </div>
            )}
          </>
        )}
        {!overview && (
          <div className={css.strip}>
            {hint && hint.name !== rooms[room][0] && (
              <span className={css.thumbLabel} style={{ left: hint.left }}>
                {hint.name}
              </span>
            )}
            <div
              className={css.thumbs}
              ref={list}
              onScroll={(e) => {
                const hovered =
                  e.currentTarget.querySelector<HTMLButtonElement>(
                    "button:hover, button:focus-visible",
                  );
                if (hovered) showHint(hovered, hovered.ariaLabel ?? "");
                else setHint(null);
              }}
              role="group"
              aria-label="Przejdź do pomieszczenia"
            >
              {rooms.map(([name], i) => (
                <button
                  type="button"
                  key={name}
                  onClick={() => visit(i)}
                  aria-label={name}
                  aria-pressed={room === i}
                  onMouseEnter={(e) => showHint(e.currentTarget, name)}
                  onMouseLeave={() => setHint(null)}
                  onFocus={(e) => showHint(e.currentTarget, name)}
                  onBlur={() => setHint(null)}
                  style={{ backgroundImage: "url(" + root + i + ".jpg)" }}
                />
              ))}
            </div>
          </div>
        )}
      </div>
      {overview && (
        <p className={css.note}>
          Przykładowa aranżacja · Przeciągnij, aby obrócić dom
        </p>
      )}
    </>
  );
}
