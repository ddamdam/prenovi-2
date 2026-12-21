"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import PlotResults from "./PlotResults";
import Parcel3D from "./Parcel3D";
import { ArrowUpRight, MapPin, Search, LoaderCircle } from "lucide-react";
import { analyze, insideParcel, type Parcel, type XY } from "./plotGeometry";
import type { MapTarget } from "./ParcelMap";
import css from "./ParcelFinder.module.css";

const ParcelMap = dynamic(() => import("./ParcelMap"), {
  ssr: false,
  loading: () => <p className={css.wait}>Wczytuję mapę…</p>,
});
import { usePlot } from "./PlotSelection";
type Place = {
  lat: number;
  lng: number;
  name: string;
  number: boolean;
  street: boolean;
  province?: string;
  county?: string;
  commune?: string;
};
type Match = { id: string; name: string };
type LookupResult = {
  parcel?: Parcel;
  places?: Place[];
  matches?: Match[];
  error?: string;
};
type RequestData =
  | { mode: "point"; lat: number; lng: number; fromAddress?: boolean }
  | { mode: "address" | "id" | "both"; query: string };

function locationText(p: Place) {
  return [
    p.province && "woj. " + p.province,
    p.county && "pow. " + p.county,
    p.commune && "gm. " + p.commune,
  ]
    .filter(Boolean)
    .join(" · ");
}

export default function ParcelFinder({
  onConfirm,
  guide = false,
}: {
  onConfirm?: (p: Parcel) => void;
  guide?: boolean;
}) {
  const { selection, save } = usePlot();
  const picker = !!onConfirm;
  const [draft, setDraft] = useState<Parcel | null>(selection?.parcel ?? null);
  const parcel = picker ? draft : selection?.parcel;
  const [query, update] = useState("");
  const [target, setTarget] = useState<MapTarget | null>(() =>
    selection ? { bounds: selection.parcel.rings } : null,
  );
  const [places, setPlaces] = useState<Place[]>([]);
  const [province, setProvince] = useState("");
  const [location, setLocation] = useState("");
  const [matches, setMatches] = useState<Match[]>([]);
  const [pending, setPending] = useState<"search" | "map" | null>(null);
  const busy = pending !== null;
  const [message, notify] = useState("");
  const inflight = useRef<AbortController | null>(null);
  const recent = useRef(
    new Map<string, { until: number; data: LookupResult }>(),
  );
  const timer = useRef<number | undefined>(undefined);
  const [view3D, setView3D] = useState(false);
  const result = useMemo(
    () => (parcel && !picker ? analyze(parcel) : null),
    [parcel, picker],
  );
  const [resultsOpen, openResults] = useState(false);
  const current =
    selection?.model && result
      ? result.matches.find((m) => m.model.name === selection.model)
      : undefined;
  const preview = useMemo(
    () =>
      current && selection?.rect
        ? { ...current, rect: selection.rect }
        : current,
    [current, selection?.rect],
  );
  const provinces = [
    ...new Set(places.map((p) => p.province).filter(Boolean)),
  ].sort((a, b) => a.localeCompare(b, "pl"));
  const fieldId = picker ? "dialog-lookup" : "lookup";
  const localId = useRef<string | undefined>(undefined);
  useEffect(() => {
    // A pick in the verification dialog can replace an earlier search above.
    if (picker || selection?.parcel.id === localId.current) return;
    localId.current = selection?.parcel.id;
    clearSearch();
    update(selection?.parcel.id ?? "");
    setTarget(selection ? { bounds: selection.parcel.rings } : null);
  }, [picker, selection?.parcel.id]);
  useEffect(
    () => () => {
      inflight.current?.abort();
      window.clearTimeout(timer.current);
    },
    [],
  );
  function clearSearch() {
    window.clearTimeout(timer.current);
    inflight.current?.abort();
    setPending(null);
    setMatches([]);
    setPlaces([]);
    setLocation("");
    setProvince("");
    notify("");
  }
  function changeParcel(next: Parcel | null) {
    if (picker) setDraft(next);
    else if (next?.id !== selection?.parcel.id) {
      localId.current = next?.id;
      openResults(false);
      setView3D(false);
      save(next ? { parcel: next } : null);
    }
  }
  function pick(place: Place) {
    clearSearch();
    update(place.name);
    setLocation(locationText(place));
    if (place.number)
      lookup({
        mode: "point",
        lat: place.lat,
        lng: place.lng,
        fromAddress: true,
      });
    else {
      changeParcel(null);
      setTarget({
        point: [place.lat, place.lng],
        zoom: place.street ? 17 : 16,
      });
    }
  }
  async function lookup(req: RequestData, suggest = false, point?: XY) {
    window.clearTimeout(timer.current);
    inflight.current?.abort();
    const controller = new AbortController();
    inflight.current = controller;
    const mapClick = req.mode === "point" && !req.fromAddress;
    setPending(mapClick ? "map" : "search");
    notify("");
    setPlaces([]);
    setProvince("");
    setMatches([]);
    try {
      const cache = recent.current;
      const now = Date.now();
      for (const [key, value] of cache)
        if (value.until <= now) cache.delete(key);
      const key =
        req.mode === "point"
          ? JSON.stringify([req.lat, req.lng])
          : req.mode + ":" + req.query.trim();
      const cached = point
        ? Array.from(cache.values()).find(
            ({ data }) => data.parcel && insideParcel(data.parcel, point),
          )
        : cache.get(key);
      let data: LookupResult;
      if (cached) data = cached.data;
      else {
        const read = async (request: RequestData): Promise<LookupResult> => {
          const r = await fetch("/api/dzialki/", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(request),
            signal: controller.signal,
          });
          return r.json();
        };
        if (req.mode === "both") {
          const [address, plot] = await Promise.all([
            read({ mode: "address", query: req.query }).catch(
              (): LookupResult => ({}),
            ),
            read({ mode: "id", query: req.query.replace(/,\s*/g, " ") }).catch(
              (): LookupResult => ({}),
            ),
          ]);
          data =
            address.places?.length && plot.matches?.length
              ? { ...plot, places: address.places }
              : address.places?.length
                ? address
                : plot;
        } else data = await read(req);
        if (controller.signal.aborted) return;
        if (data.parcel || data.places?.length || data.matches?.length) {
          const entry = { until: Date.now() + 300000, data };
          if (!point) cache.set(key, entry);
          if (data.parcel)
            cache.set("id:" + data.parcel.id, {
              ...entry,
              data: { parcel: data.parcel },
            });
          while (cache.size > 20) cache.delete(cache.keys().next().value!);
        }
      }
      if (data.error) {
        if (!suggest) notify(data.error);
      } else if (
        !suggest &&
        req.mode !== "both" &&
        data.places?.length === 1 &&
        !data.matches?.length
      )
        pick(data.places[0]);
      else if (data.matches || data.places) {
        setPlaces(data.places ?? []);
        setMatches(data.matches ?? []);
      } else if (data.parcel) {
        changeParcel(data.parcel);
        if (!picker) openResults(true);
        setTarget(mapClick ? null : { bounds: data.parcel.rings });
        if (req.mode !== "point" || mapClick) update(data.parcel.id);
      } else notify("Spróbuj ponownie lub wybierz działkę na mapie.");
    } catch {
      if (!controller.signal.aborted && !suggest)
        notify("Nie udało się połączyć. Możesz podać wymiary ręcznie.");
    } finally {
      if (!controller.signal.aborted) setPending(null);
    }
  }
  function search(text: string, suggest = false) {
    const value = text.trim().replace(/\s+/g, " ");
    if (/^\d{6}_/.test(value)) {
      if (!suggest) lookup({ mode: "id", query: value });
      return;
    }
    if (/^\d+(?:\/\d+)?$/.test(value)) {
      if (!suggest) notify("Dodaj miejscowość lub obręb, np. Marki 15/2.");
      return;
    }
    const reversed = value.match(/^(\d+(?:\/\d+)?)\s*,?\s+(.+)$/);
    const query = reversed ? reversed[2] + " " + reversed[1] : value;
    const street = /,\s*\p{L}|(?:^|\s)(?:ul|al|os|pl)\.\s*/iu.test(query);
    const mode =
      !street && /[\s,]\d+(?:\/\d+)?$/.test(query) ? "both" : "address";
    lookup({ mode, query }, suggest);
  }
  const listing = places.length > 0 || matches.length > 0;
  const filtered = places.filter((p) => !province || p.province === province);
  return (
    <section
      id={picker ? undefined : "mapa"}
      className={picker ? css.picker : "wrap " + css.section}
    >
      {!picker && <h2>Zobacz dom na swojej działce</h2>}
      <div className={css.box}>
        <div className={css.search}>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              search(query);
            }}
          >
            <label htmlFor={fieldId}>
              Miejscowość, adres lub numer działki
            </label>
            <div className={css.field}>
              <MapPin size={19} aria-hidden />
              <input
                id={fieldId}
                required
                maxLength={120}
                value={query}
                autoComplete="off"
                type="search"
                enterKeyHint="search"
                onChange={(e) => {
                  const value = e.target.value;
                  clearSearch();
                  update(value);
                  if (value.trim().length >= 3)
                    timer.current = window.setTimeout(
                      () => search(value, true),
                      300,
                    );
                }}
                onKeyDown={(e) => {
                  if (e.key === "Escape" && listing) {
                    e.preventDefault();
                    clearSearch();
                  }
                }}
                placeholder="Adres lub numer działki"
              />
              <button aria-label="Szukaj działki">
                <Search size={19} />
                <span>Szukaj</span>
              </button>
            </div>
          </form>
          {location && <p className={css.locality}>{location}</p>}
          <div role="status" className={css.status}>
            {pending === "search" ? (
              <span>
                <LoaderCircle size={16} /> Szukam…
              </span>
            ) : (
              message
            )}
          </div>
          {listing && (
            <>
              {provinces.length > 1 && (
                <select
                  className={css.filter}
                  aria-label="Filtruj według województwa"
                  value={province}
                  onChange={(e) => setProvince(e.target.value)}
                >
                  <option value="">
                    Wszystkie województwa ({places.length})
                  </option>
                  {provinces.map((p) => (
                    <option key={p}>{p}</option>
                  ))}
                </select>
              )}
              <div
                className={css.list}
                key={province}
                aria-label="Wyniki wyszukiwania"
              >
                {matches.map((m) => (
                  <button
                    type="button"
                    key={m.id}
                    onClick={() => {
                      update(m.id);
                      lookup({ mode: "id", query: m.id });
                    }}
                  >
                    {m.name}
                    <small>{m.id}</small>
                  </button>
                ))}
                {filtered.map((p, i) => (
                  <button type="button" key={i} onClick={() => pick(p)}>
                    {matches.length > 0 && "Adres · "}
                    {p.name}
                    <small>{locationText(p)}</small>
                  </button>
                ))}
              </div>
            </>
          )}
          {!listing && (
            <div className={css.options}>
              {!picker && !parcel && (
                <a href={guide ? "#wymiary" : "/zakup-dzialki/#wymiary"}>
                  Wpisz wymiary
                </a>
              )}
              {parcel && (
                <button
                  type="button"
                  onClick={() => setTarget({ bounds: parcel.rings })}
                >
                  Pokaż całą działkę
                </button>
              )}
            </div>
          )}
        </div>
        <div className={css.map}>
          <ParcelMap
            parcel={parcel ?? null}
            target={target}
            preview={preview}
            onPick={(lat, lng, point) => {
              clearSearch();
              lookup({ mode: "point", lat, lng }, false, point);
            }}
          />
          {pending === "map" ? (
            <div className={css.hint} role="status">
              <LoaderCircle size={16} /> Pobieram granice z GUGiK…
            </div>
          ) : (
            current &&
            preview &&
            parcel && (
              <Parcel3D
                key={parcel.id + current.model.slug}
                parcel={parcel}
                model={current.model}
                initial={current.rect}
                open={view3D}
                setOpen={setView3D}
                changeHouse={
                  result && result.matches.length > 1
                    ? () => {
                        setView3D(false);
                        openResults(true);
                      }
                    : undefined
                }
                rect={preview.rect}
                onChange={(rect) =>
                  save({ parcel, model: current.model.name, rect })
                }
              />
            )
          )}
          {!parcel && !busy && (
            <div className={css.hint}>
              <MapPin size={16} />
              Kliknij działkę na mapie
            </div>
          )}
        </div>
        {!listing && parcel && (
          <div
            className={css.info}
            aria-live="polite"
            inert={busy}
            hidden={!!message}
          >
            <div>
              <h3>
                Działka {parcel.no}
                {result &&
                  " · ok. " + result.metres.toLocaleString("pl-PL") + " m²"}
              </h3>
              <p>
                {parcel.town}, {parcel.region}
                {current && " · " + current.model.name}
              </p>
            </div>
            {picker ? (
              <button
                className="btn"
                type="button"
                onClick={() => onConfirm(parcel)}
              >
                Wybierz tę działkę <ArrowUpRight size={17} />
              </button>
            ) : result?.matches.length ? (
              <button
                className="btn"
                type="button"
                onClick={() => openResults(true)}
              >
                {current ? "Zmień dom" : "Zobacz pasujące domy"} (
                {result.matches.length}) <ArrowUpRight size={17} />
              </button>
            ) : (
              <p>
                {result?.complex
                  ? "Złożony obrys wymaga indywidualnej oceny."
                  : "Nie znaleźliśmy dopasowania w sprawdzonych ustawieniach. Doradca może ocenić inne możliwości."}
              </p>
            )}
            {!picker && (current || !result?.matches.length) && (
              <a
                className="btn"
                href={guide ? "#pomoc" : "/zakup-dzialki/#pomoc"}
              >
                Poproś o weryfikację <ArrowUpRight size={17} />
              </a>
            )}
          </div>
        )}
      </div>
      {resultsOpen && parcel && result && result.matches.length > 0 && (
        <PlotResults
          key={parcel.id}
          result={result}
          parcel={parcel}
          close={() => openResults(false)}
          show3D={(model) => {
            save({
              parcel,
              model,
              rect:
                selection?.model === model
                  ? selection.rect
                  : result.matches.find((m) => m.model.name === model)?.rect,
            });
            openResults(false);
            setView3D(true);
          }}
        />
      )}
    </section>
  );
}
