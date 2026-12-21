import { createHash } from "node:crypto";
import nodemailer from "nodemailer";
import { configPath, houses } from "../../data";
import { decode } from "../../variantCode";
import { mailEnabled, siteOrigin } from "./settings";

const recent = new Map<string, number>();
const fail = (status: number) => Response.json({ sent: false }, { status });

export async function POST(request: Request) {
  if (!mailEnabled()) return fail(503);
  if (
    !request.headers.get("content-type")?.startsWith("application/json") ||
    request.headers.get("sec-fetch-site") === "cross-site" ||
    Number(request.headers.get("content-length")) > 2048
  )
    return fail(400);
  const raw = await request.text();
  if (raw.length > 2048) return fail(400);
  let data;
  try {
    data = JSON.parse(raw);
  } catch {
    return fail(400);
  }
  const email = typeof data?.email === "string" ? data.email.trim() : "";
  const house = houses.find((h) => h.slug === data?.slug);
  if (
    !house ||
    email.length > 254 ||
    !/^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(email)
  )
    return fail(400);
  const landing = data.kind === "plans";
  const marketing = data.mailing === true;
  let text: string;
  if (landing) {
    if (
      typeof data.name !== "string" ||
      !/^[\p{L}\p{M} '\u2019-]{1,60}$/u.test(data.name) ||
      !data.name.trim() ||
      typeof data.phone !== "string" ||
      !/^(?:\+48[ -]?)?[1-9](?:[ -]?\d){8}$/.test(data.phone)
    )
      return fail(400);
    text = [
      "Prośba o rzuty domu " + house.name,
      "Imię: " + data.name.trim(),
      "Telefon: " + data.phone,
      "E-mail: " + email,
      "Zgoda na oferty e-mailem: " + (marketing ? "tak" : "nie"),
      "Zgoda na oferty telefoniczne: " + (data.calls === true ? "tak" : "nie"),
      "Strona: " +
        (data.page === "/domy-przyszlosci/"
          ? "/domy-przyszlosci/"
          : "/landing/"),
    ].join("\n");
  } else {
    if (
      data.kind !== "variant" ||
      typeof data.code !== "string" ||
      !decode(house, data.code)
    )
      return fail(400);
    // Both the host and model path are server-controlled.
    const url = new URL("/" + configPath(house) + "/", siteOrigin());
    url.searchParams.set("wariant", data.code);
    text = [
      "Twój projekt " + house.name + " · " + house.area + " m²",
      "Cena bazowa brutto: " + house.price + " zł. Dodatki wyceniamy osobno.",
      "",
      "Otwórz zapisany wariant, żeby wrócić do swoich wyborów, pobrać PDF lub zapytać o wycenę:",
      url.href,
      "",
      "Zespół Prenovi",
    ].join("\n");
  }
  const now = Date.now();
  for (const [k, t] of recent) if (now - t > 600000) recent.delete(k);
  const key = createHash("sha256")
    .update(data.kind + ":" + email.toLowerCase())
    .digest("hex");
  if (recent.has(key) || recent.size >= 50) return fail(429);
  recent.set(key, now);
  const env = process.env;
  const port = Number(env.SMTP_PORT || 587);
  const transport = nodemailer.createTransport({
    host: env.SMTP_HOST,
    port,
    secure: port === 465,
    requireTLS: true,
    auth: { user: env.SMTP_USER, pass: env.SMTP_PASSWORD },
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 20000,
  });
  try {
    const result = await transport.sendMail({
      from: env.SMTP_FROM,
      to: landing ? env.LEADS_TO : email,
      subject:
        (landing ? "Pobranie rzutów " : "Twoja konfiguracja ") +
        house.name +
        " | Prenovi",
      text,
    });
    if (!result.accepted.length) throw Error("Rejected");
  } catch {
    recent.delete(key);
    return fail(502);
  }
  if (!landing && marketing) {
    // Never retry the customer message just because the separate opt-in failed.
    try {
      const notice = await transport.sendMail({
        from: env.SMTP_FROM,
        to: env.LEADS_TO,
        subject: "Zgoda na oferty e-mailem | " + house.name,
        text: [
          "Konfigurator Prenovi",
          email,
          "Chcę otrzymywać oferty Prenovi e-mailem.",
          new Date(now).toISOString(),
          text,
        ].join("\n"),
      });
      if (!notice.accepted.length) throw Error("Rejected");
    } catch {
      return Response.json({ sent: true, optInFailed: true });
    }
  }
  return Response.json({ sent: true });
}
