// Only the boolean crosses the server/client boundary.
export function mailEnabled() {
  const env = process.env;
  return Boolean(
    env.PRENOVI_MAIL === "smtp" &&
    env.SMTP_HOST &&
    env.SMTP_FROM &&
    env.SMTP_USER &&
    env.SMTP_PASSWORD &&
    env.LEADS_TO &&
    siteOrigin(),
  );
}

export function siteOrigin() {
  const domain = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  const url = process.env.PRENOVI_SITE_URL || (domain && "https://" + domain);
  if (!url || !URL.canParse(url)) return;
  const site = new URL(url);
  if (site.protocol === "https:") return site.origin;
}
