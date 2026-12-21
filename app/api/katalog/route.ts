import nodemailer from "nodemailer";
import path from "node:path";
import { createHash } from "node:crypto";

const sent = new Map<string, number>();
export async function POST(request: Request) {
  const fail = (status: number) => Response.json({ sent: false }, { status });
  if (process.env.CATALOG_DELIVERY !== "smtp") return fail(503);
  if (
    !request.headers.get("content-type")?.startsWith("application/json") ||
    request.headers.get("sec-fetch-site") === "cross-site" ||
    Number(request.headers.get("content-length")) > 2048
  )
    return fail(400);
  const data = await request.json().catch(() => null);
  const email = typeof data?.email === "string" ? data.email.trim() : "";
  if (
    email.length > 254 ||
    !/^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(email)
  )
    return fail(400);
  const {
    SMTP_HOST: host,
    SMTP_USER: user,
    SMTP_PASSWORD: pass,
    SMTP_FROM: from,
  } = process.env;
  const port = Number(process.env.SMTP_PORT || 587);
  if (!host || !from || !user || !pass) return fail(503);
  const now = Date.now();
  for (const [k, t] of sent) if (now - t > 600000) sent.delete(k);
  const key = createHash("sha256").update(email.toLowerCase()).digest("hex");
  if (sent.has(key) || sent.size >= 50) return fail(429);
  sent.set(key, now);
  try {
    const transport = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      requireTLS: true,
      auth: { user, pass },
      connectionTimeout: 10000,
      greetingTimeout: 10000,
      socketTimeout: 30000,
    });
    const info = await transport.sendMail({
      from,
      to: email,
      subject: "Twój katalog domów Prenovi",
      text: "Dzień dobry!\n\nW załączniku przesyłamy katalog domów STARTER i MASTER. Na stronie 2 znajdziesz porównanie cen i minimalnych wymiarów działek. Kolejne strony pokazują rzuty i metraże pomieszczeń.\n\nMasz pytanie o konkretny projekt? Zadzwoń pod numer 795 700 707.\n\nZespół Prenovi",
      attachments: [
        {
          filename: "Katalog-Prenovi.pdf",
          path: path.join(process.cwd(), "public", "katalog-prenovi.pdf"),
          contentType: "application/pdf",
        },
      ],
    });
    if (!info.accepted.length) throw Error("Rejected");
    return Response.json({ sent: true });
  } catch {
    sent.delete(key);
    return fail(502);
  }
}
