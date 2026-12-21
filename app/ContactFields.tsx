import { useState } from "react";
import css from "./ContactFields.module.css";

const fields = [
  {
    label: "Imię",
    type: "text",
    auto: "given-name",
    pattern: String.raw`.*\S.*`,
    error: "Wpisz imię.",
  },
  {
    label: "Adres e-mail",
    type: "email",
    auto: "email",
    pattern: String.raw`.+@.+\..+`,
    error: "Wpisz pełny adres e-mail.",
  },
  {
    label: "Telefon",
    type: "tel",
    auto: "tel",
    pattern: String.raw`(?:[+]48[ \-]?)?[1-9](?:[ \-]?[0-9]){8}`,
    error: "Wpisz 9 cyfr, np. 500 123 456.",
  },
];
export default function ContactFields() {
  const [invalid, setInvalid] = useState("");
  return (
    <div className={css.fields}>
      {fields.map(({ label, type, auto, pattern, error }) => (
        <label key={auto}>
          <input
            required
            type={type}
            name={auto}
            autoComplete={auto}
            placeholder=" "
            pattern={pattern}
            aria-invalid={invalid === auto || undefined}
            onInvalid={(e) => {
              e.preventDefault();
              if (
                e.currentTarget.form?.querySelector("input:invalid") ===
                e.currentTarget
              ) {
                setInvalid(auto);
                e.currentTarget.focus();
              }
            }}
            onChange={() => {
              if (invalid === auto) setInvalid("");
            }}
          />
          <span>{label}</span>
          {invalid === auto && <small role="alert">{error}</small>}
        </label>
      ))}
    </div>
  );
}
