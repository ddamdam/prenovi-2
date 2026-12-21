import { guides } from "../guides";
import { BuildGuide } from "../BuildGuide";
import Configurator from "../Configurator";
import { notFound, permanentRedirect } from "next/navigation";
import { houses, nav, configPath } from "../data";
import {
  Home,
  Contact,
  Catalog,
  Journal,
  Project,
  Story,
  content,
} from "../sections";
import { Compare, FAQ } from "../ui";
import ParcelFinder from "../ParcelFinder";
import About, { aboutDescription } from "../About";
import { heroIds, heroNames } from "../heroNames";
import CatalogRequest from "../landing/CatalogRequest";
import { mailEnabled } from "../api/mail/settings";
const titles: Record<string, string> = {
  "": "Domy z prefabrykatów betonowych",
  hero: "Porównaj wersje strony głównej",
  ...Object.fromEntries(
    heroIds.map((id) => ["hero/" + id, "Strona główna · " + heroNames[id]]),
  ),
  ...Object.fromEntries(nav.flatMap((n) => n.links.map(([l, s]) => [s, l]))),
  "o-nas": "O Prenovi – domy z prefabrykatów betonowych",
  projekty: "Projekty i ceny domów",
  ...Object.fromEntries(houses.map((h) => [h.slug, h.name])),
  ...Object.fromEntries(
    houses.map((h) => [configPath(h), "Konfigurator 2D i 360° · " + h.name]),
  ),
  ...Object.fromEntries(
    Object.entries(content).map(([s, v]) => [s, v.title + " " + v.date]),
  ),
};
type Props = { params: Promise<{ path?: string[] }> };
export function generateStaticParams() {
  return Object.keys(titles).map((s) => ({ path: s ? s.split("/") : [] }));
}
export async function generateMetadata({ params }: Props) {
  const s = (await params).path?.join("/") || "";
  return {
    title: titles[s],
    description:
      guides[s]?.desc ||
      (s === "o-nas" && aboutDescription) ||
      houses.find((h) => h.slug === s)?.description ||
      content[s]?.body[0]?.slice(0, 160) ||
      "Domy z prefabrykatów betonowych Prenovi. Zobacz projekty, ceny i realizacje.",
  };
}
export default async function Page({ params }: Props) {
  const s = (await params).path?.join("/") || "";
  if (!s) return <Home />;
  if (s === "katalog") permanentRedirect("/katalog-prenovi/");
  if (s === "katalog-prenovi")
    return <CatalogRequest live={process.env.CATALOG_DELIVERY === "smtp"} />;
  if (s === "hero") return <Home variant="preview" />;
  const hero = heroIds.find((id) => s === "hero/" + id);
  if (hero) return <Home variant={hero} />;
  if (s === "konfigurator") {
    const starter = houses.find((h) => h.slug === "prenovi-87") ?? houses[0];
    return (
      <Configurator key={s} house={starter} chooseHouse mailEnabled={mailEnabled()} />
    );
  }
  const model = houses.find((h) => configPath(h) === s);
  if (model)
    return <Configurator key={s} house={model} mailEnabled={mailEnabled()} />;
  if (Object.hasOwn(guides, s)) return <BuildGuide slug={s} />;
  if (s === "kontakt") return <Contact />;
  if (s === "porownanie") return <Compare />;
  if (s === "blog" || s === "realizacje")
    return <Journal blog={s === "blog"} />;
  if (["projekty", "prenovi-master", "prenovi-starter"].includes(s))
    return (
      <>
        <Catalog filter={s.split("-")[1]?.toUpperCase()} />
        <div id="dzialka">
          <ParcelFinder />
        </div>
        <FAQ />
      </>
    );
  const h = houses.find((h) => h.slug === s);
  if (h) return <Project h={h} />;
  if (Object.hasOwn(content, s)) return <Story s={s} />;
  if (s === "o-nas") return <About />;
  notFound();
}
