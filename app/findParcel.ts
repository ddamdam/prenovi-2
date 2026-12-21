import {
  lookupGugik,
  type LookupResult,
  type ParcelRequest,
} from "./parcelLookup";

// Keep valid no-results and validation responses. Only retry transport failures.
async function viaServer(
  request: ParcelRequest,
  signal: AbortSignal,
): Promise<LookupResult> {
  const response = await fetch("/api/dzialki/", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(request),
    signal,
  });
  if (!response.ok && ![400, 404, 422].includes(response.status))
    throw Error("Parcel lookup unavailable");
  return response.json();
}

export async function findParcel(request: ParcelRequest, signal: AbortSignal) {
  const controller = new AbortController();
  const cancel = () => controller.abort();
  if (signal.aborted) throw signal.reason;
  signal.addEventListener("abort", cancel, { once: true });
  const timeout = window.setTimeout(cancel, 11000);
  const primary = viaServer(request, controller.signal);
  // UUG and ULDK also accept requests directly from the browser. Start that
  // path if the server is slow, or immediately on a network or server error.
  let timer: number;
  const fallback = new Promise<void>((start) => {
    timer = window.setTimeout(start, 1200);
    primary.catch(() => start());
  }).then(async () => {
    controller.signal.throwIfAborted();
    const result = await lookupGugik(request, controller.signal);
    return result.body;
  });
  try {
    return await Promise.any([primary, fallback]);
  } finally {
    window.clearTimeout(timer);
    window.clearTimeout(timeout);
    signal.removeEventListener("abort", cancel);
    cancel();
  }
}
