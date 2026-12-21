import { houses, priceInZloty } from "./data";

export const budgets = [550, 700, 750, 800].map((v) => String(v * 1000));
export const types = ["Parterowy", "Piętrowy"];
export const bedrooms = ["3", "4"];
export function matchingHomes(
  type: string,
  budget: string,
  beds: string,
  line = "",
) {
  return houses.filter(
    (h) =>
      h.name.startsWith(line) &&
      (!type || h.type === type) &&
      (!budget || priceInZloty(h) <= Number(budget)) &&
      h.bedrooms.includes(beds),
  );
}

export function projectLink(type = "", budget = "", beds = "") {
  const params = new URLSearchParams();
  if (type) params.set("typ", type);
  if (budget) params.set("budzet", budget);
  if (beds) params.set("sypialnie", beds);
  return "/projekty/" + (params.size ? "?" + params.toString() : "");
}
