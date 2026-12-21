import { NextResponse } from "next/server";
import { insideParcel, type Parcel, type XY } from "../../plotGeometry";
import { metric } from "../../parcelProjection";
import { lookupGugik } from "../../parcelLookup";

const reply = (body: unknown, status = 200) =>
  NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
// Only cache verified, small public outlines. Never store searches or contacts.
const outlines = new Map<string, { parcel: Parcel; until: number }>();
function cachedParcel(input: string | XY) {
  const key = typeof input === "string" ? input : metric.inverse(input);
  const now = Date.now();
  for (const [id, entry] of outlines) {
    if (entry.until <= now) outlines.delete(id);
    else if (
      typeof key === "string" ? id === key : insideParcel(entry.parcel, key)
    )
      return entry.parcel;
  }
}

export async function POST(req: Request) {
  const data = await req.json().catch(() => null);
  if (!data || typeof data !== "object")
    return reply({ error: "Podaj adres lub obręb z numerem działki." }, 400);
  const signal = AbortSignal.any([req.signal, AbortSignal.timeout(10500)]);
  try {
    const { body, status } = await lookupGugik(data, signal, cachedParcel);
    // Reading a cached outline must not extend its five-minute lifetime.
    if (body.parcel && outlines.get(body.parcel.id)?.parcel !== body.parcel) {
      const { id, rings } = body.parcel;
      if (id && rings.reduce((n, r) => n + r.length, 0) <= 600) {
        outlines.set(id, { parcel: body.parcel, until: Date.now() + 300_000 });
        if (outlines.size > 128) outlines.delete(outlines.keys().next().value!);
      }
    }
    return reply(body, status);
  } catch {
    return reply(
      {
        error:
          "Nie udało się pobrać danych działki. Spróbuj ponownie za chwilę.",
      },
      503,
    );
  }
}
