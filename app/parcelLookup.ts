import type { Parcel, XY } from "./plotGeometry";

export type Place = {
  lat: number;
  lng: number;
  name: string;
  number: boolean;
  street: boolean;
  province?: string;
  county?: string;
  commune?: string;
};
export type Match = { id: string; name: string };
export type LookupResult = {
  parcel?: Parcel;
  places?: Place[];
  matches?: Match[];
  error?: string;
};

export type ParcelRequest =
  | { mode: "point"; lat: number; lng: number }
  | { mode: "address" | "id"; query: string };

const reply = (body: LookupResult, status = 200) => ({ body, status });
const missing = () =>
  reply(
    { error: "Brak wyniku. Sprawdź obręb i numer lub wskaż działkę na mapie." },
    404,
  );
const parcel = "https://uldk.gugik.gov.pl/";

export async function lookupGugik(
  data: ParcelRequest,
  signal: AbortSignal,
  cachedParcel?: (key: string | XY) => Parcel | undefined,
) {
  const query =
    data && "query" in data && typeof data.query === "string"
      ? data.query.trim().replace(/\s+/g, " ")
      : "";
  const invalid = () =>
    reply({ error: "Podaj adres lub obręb z numerem działki." }, 400);
  if (query.length > 120) return invalid();
  async function get(url: string, params: Record<string, string>) {
    const res = await fetch(url + "?" + new URLSearchParams(params), {
      signal,
      cache: "no-store",
      credentials: "omit",
      referrerPolicy: "no-referrer",
    });
    if (!res.ok) throw Error("GUGiK");
    return res.text();
  }
  if (data?.mode === "address") {
    if (query.length < 3) return invalid();
    const json = JSON.parse(
      await get("https://services.gugik.gov.pl/uug/", {
        request: "GetAddress",
        address: query,
        srid: "4326",
      }),
    );
    const places = Object.values(json.results ?? {})
      .map((p: any) => {
        // Street results can return the administrative address only in jednostka.
        const [, province, county, commune] = String(p.jednostka ?? "")
          .replace(/[{}"]/g, "")
          .split(",")
          .map((s) => s.trim());
        return {
          name: [p.city, [p.street, p.number].filter(Boolean).join(" "), p.code]
            .filter(Boolean)
            .join(", "),
          province: p.voivodeship || province,
          county: p.county || county,
          commune: p.commune || commune,
          lat: Number(p.y),
          lng: Number(p.x),
          number: !!p.number,
          street: !!p.street,
        };
      })
      .filter(
        (p) => p.name && p.lat > 48 && p.lat < 56 && p.lng > 13 && p.lng < 25,
      );
    return places.length
      ? reply({ places })
      : reply(
          {
            error:
              "Nie znaleźliśmy adresu. Sprawdź nazwę miejscowości lub wskaż działkę na mapie.",
          },
          404,
        );
  }
  let params: Record<string, string>;
  if (data?.mode === "point") {
    const { lat, lng } = data;
    if (
      !Number.isFinite(lat) ||
      !Number.isFinite(lng) ||
      lat < 48 ||
      lat > 56 ||
      lng < 13 ||
      lng > 25
    )
      return invalid();
    const cached = cachedParcel?.([lng, lat]);
    if (cached) return reply({ parcel: cached });
    params = { request: "GetParcelByXY", xy: lng + "," + lat + ",4326" };
  } else if (data?.mode === "id") {
    if (!/^[\p{L}\d., /_()-]+$/u.test(query) || !/[0-9]/.test(query))
      return invalid();
    if (!/^\d{6}_\d\.\d{4}\./.test(query)) {
      if (!query.includes(" "))
        return reply(
          {
            error:
              "Wpisz nazwę obrębu i numer, np. Marki 15/2, lub pełny identyfikator.",
          },
          400,
        );
      params = { request: "GetParcelByIdOrNr", id: query };
    } else {
      const cached = cachedParcel?.(query);
      if (cached) return reply({ parcel: cached });
      params = { request: "GetParcelById", id: query };
    }
  } else return invalid();
  const short = params.request === "GetParcelByIdOrNr";
  const [status, ...rows] = (
    await get(parcel, {
      ...params,
      result: short
        ? "teryt,commune,region,parcel,county"
        : "teryt,commune,region,parcel,county,geom_wkt",
      srid: "2180",
    })
  )
    .trim()
    .split(/\r?\n/);
  // GetParcelByIdOrNr returns a count, while XY and full IDs return 0 on success.
  if (!rows.length || (short ? !/^\d+$/.test(status) : status !== "0"))
    return missing();
  if (short) {
    const matches = rows.slice(0, 20).map((row) => {
      const [id, town, region, no, county] = row.split("|");
      return {
        id,
        name: [
          "Działka " + no,
          town,
          region && "obręb " + region,
          county &&
            (/^pow(iat|\.)\s/i.test(county) ? county : "pow. " + county),
        ]
          .filter(Boolean)
          .join(" · "),
      };
    });
    return reply({ matches });
  }
  const [id, town, region, no, , wkt] = rows[0].split("|");
  const shape = wkt?.replace(/^SRID=2180;/i, "");
  if (!shape?.match(/^POLYGON\s*\(/i))
    return reply(
      {
        error: "Działka ma złożony obrys. Skorzystaj ze sprawdzenia ręcznego.",
      },
      422,
    );
  const rings = Array.from(shape.matchAll(/\(([^()]+)\)/g), (m) =>
    m[1]
      .split(",")
      .map((pair) => pair.trim().split(/\s+/).slice(0, 2).map(Number) as XY),
  );
  if (
    !rings.length ||
    rings.some(
      (r) =>
        r.length < 4 ||
        r.some(([x, y]) => !(x > 0 && x < 1e6 && y > 0 && y < 1e6)),
    )
  )
    return missing();
  const outline = { id, town, region, no, rings };
  return reply({ parcel: outline });
}
