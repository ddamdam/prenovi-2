import { PDFDocument, PDFName, PDFString, rgb } from "pdf-lib";
import fontkit from "@pdf-lib/fontkit";
import type { House } from "./data";
import type { Group } from "./ConfigSummary";

async function file(path: string) {
  const response = await fetch(path);
  if (!response.ok) throw Error("Missing file");
  return response.blob();
}

// SVG images rendered as a single canvas source cannot reference external files.
async function snapshot(source: SVGSVGElement) {
  const svg = source.cloneNode(true) as SVGSVGElement;
  const assets = new Map<string, Promise<string>>();
  async function inline(path: string) {
    const blob = await file(path);
    return new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(blob);
    });
  }
  await Promise.all(
    [...svg.querySelectorAll("image")].map(async (el) => {
      const path = el.href.baseVal;
      if (!assets.has(path)) assets.set(path, inline(path));
      el.setAttribute("href", (await assets.get(path))!);
    }),
  );
  const canvas = document.createElement("canvas");
  canvas.width = 1536;
  canvas.height = 864;
  svg.setAttribute("width", "1536");
  svg.setAttribute("height", "864");
  svg.setAttribute("preserveAspectRatio", "xMidYMid slice");
  const photo = new Image();
  const object = URL.createObjectURL(
    new Blob([new XMLSerializer().serializeToString(svg)], {
      type: "image/svg+xml",
    }),
  );
  try {
    photo.src = object;
    await photo.decode();
    const ctx = canvas.getContext("2d")!;
    ctx.drawImage(photo, 0, 0);
    return canvas.toDataURL("image/jpeg", 0.94);
  } finally {
    URL.revokeObjectURL(object);
  }
}

export async function downloadVariant({
  svg,
  house,
  groups,
  link,
  view,
}: {
  svg: SVGSVGElement;
  house: House;
  groups: Group[];
  link: string;
  view: string;
}) {
  const pdf = await PDFDocument.create();
  pdf.registerFontkit(fontkit);
  pdf.setTitle("Prenovi · " + house.name + " · Twoja konfiguracja");
  const embed = async (weight: string) =>
    pdf.embedFont(
      await (await file("/GeneralSans-" + weight + ".ttf")).arrayBuffer(),
      { customName: "GeneralSans-" + weight },
    );
  const [normal, bold, photo] = await Promise.all([
    embed("Regular"),
    embed("Semibold"),
    snapshot(svg).then((data) => pdf.embedJpg(data)),
  ]);
  const page = pdf.addPage([595, 842]);
  const green = rgb(0.06, 0.24, 0.22),
    grey = rgb(0.29, 0.38, 0.35),
    line = rgb(0.83, 0.88, 0.86);
  const print = (
    s: string,
    x: number,
    top: number,
    size = 11,
    heavy = false,
    color = green,
  ) =>
    page.drawText(s, {
      x,
      y: 842 - top,
      size,
      font: heavy ? bold : normal,
      color,
    });
  const rule = (y: number) =>
    page.drawLine({
      start: { x: 36, y: 842 - y },
      end: { x: 559, y: 842 - y },
      thickness: 0.7,
      color: line,
    });
  print("P R E N O V I", 36, 37, 14, true);
  print(
    "Twoja konfiguracja   /   " + new Date().toLocaleDateString("pl-PL"),
    372,
    37,
    10,
  );
  rule(51);
  print(house.name, 36, 86, 26, true);
  print(
    house.type +
      "   ·   " +
      house.area +
      " m²   ·   " +
      house.bedrooms +
      " sypialnie",
    36,
    106,
    11,
    false,
    grey,
  );
  const price = house.price + " zł";
  print(
    "Cena bazowa brutto",
    559 - normal.widthOfTextAtSize("Cena bazowa brutto", 10),
    78,
    10,
    false,
    grey,
  );
  print(price, 559 - bold.widthOfTextAtSize(price, 18), 102, 18, true);
  page.drawImage(photo, { x: 36, y: 842 - 415, width: 523, height: 294 });
  print(view + "   /   Wizualizacja poglądowa AI", 36, 431, 9, false, grey);
  let y = 445;
  for (const { title, rows } of groups) {
    rule(y);
    y += 15;
    print(title, 36, y, 11, true);
    const lines: string[] = [];
    for (const row of rows.length ? rows : ["Bez dodatków"]) {
      let current = "";
      for (const word of row.split(" ")) {
        const next = (current + " " + word).trim();
        if (normal.widthOfTextAtSize(next, 10) > 390) {
          lines.push(current);
          current = word;
        } else current = next;
      }
      lines.push(current);
    }
    for (const text of lines) {
      print(text, 159, y, 10);
      y += 12;
    }
    y += 4;
  }
  rule(y);
  print(
    "Stan deweloperski. Dostępność materiałów i koszt zmian potwierdzi doradca.",
    36,
    742,
    10,
    false,
    grey,
  );
  print(
    "Podsumowanie ma charakter poglądowy. Nie stanowi oferty handlowej.",
    36,
    757,
    10,
    false,
    grey,
  );
  page.drawRectangle({
    x: 36,
    y: 29,
    width: 183,
    height: 34,
    color: rgb(1, 0.855, 0.45),
  });
  print("Otwórz konfigurację", 56, 800, 11, true);
  const ann = pdf.context.obj({
    Type: "Annot",
    Subtype: "Link",
    Rect: [36, 29, 219, 63],
    Border: [0, 0, 0],
    A: { Type: "Action", S: "URI", URI: PDFString.of(link) },
  });
  page.node.set(
    PDFName.of("Annots"),
    pdf.context.obj([pdf.context.register(ann)]),
  );
  print("+48 795 700 707   /   sprzedaz@prenovi.pl", 335, 800, 10, true);
  const data = await pdf.save();
  const href = URL.createObjectURL(
    new Blob([new Uint8Array(data)], { type: "application/pdf" }),
  );
  const a = document.createElement("a");
  a.href = href;
  a.download =
    "Prenovi-" + house.name.replaceAll(" ", "-") + "-konfiguracja.pdf";
  document.body.append(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(href), 60000);
}
