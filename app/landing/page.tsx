import Campaign from "./Campaign";
import { mailEnabled } from "../api/mail/settings";

export const metadata = {
  title: "Dom w 4 miesiące – zapytaj o ofertę",
  description:
    "Porównaj ceny domów Prenovi i odbierz rzuty wybranego projektu w PDF.",
};

export default function Landing() {
  return <Campaign live={mailEnabled()} />;
}
