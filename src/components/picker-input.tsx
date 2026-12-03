"use client";

import { useState, type ComponentProps, type SyntheticEvent } from "react";

type Props = Omit<ComponentProps<"input">, "type" | "value" | "className"> & {
  type: "date" | "time";
  value: string;
  /** Hinweis im leeren Feld, zum Beispiel "Datum auswählen". */
  placeholder: string;
  /** Breite und Abstand, gelten für das ganze Feld. */
  className?: string;
};

/**
 * Datums- oder Uhrzeitfeld mit Hinweistext, solange es leer ist.
 *
 * iOS Safari zeigt ein leeres Datums- oder Uhrzeitfeld als leeren Kasten,
 * andere Browser als "tt.mm.jjjj". Der Hinweis liegt deshalb über dem Feld
 * und der native Platzhalter wird ausgeblendet. Sobald das Feld den Fokus
 * hat (Tastatureingabe am Rechner), gilt wieder die native Anzeige.
 *
 * Ist das Feld nur teilweise ausgefüllt (etwa nur die Minuten), bleibt der
 * Wert leer, der Browser meldet aber `badInput`. Dann bleibt die native
 * Anzeige stehen, sonst läge der Hinweis über der angefangenen Eingabe
 * (so in Safari am Rechner).
 */
export function PickerInput({
  value,
  placeholder,
  className = "",
  onInput,
  onKeyUp,
  onBlur,
  ...input
}: Props) {
  const [incomplete, setIncomplete] = useState(false);
  const showHint = !value && !incomplete;

  const check = (e: SyntheticEvent<HTMLInputElement>) =>
    setIncomplete(e.currentTarget.validity.badInput);

  return (
    <span className={`relative block ${className}`}>
      <input
        {...input}
        value={value}
        onInput={(e) => {
          check(e);
          onInput?.(e);
        }}
        onKeyUp={(e) => {
          check(e);
          onKeyUp?.(e);
        }}
        onBlur={(e) => {
          check(e);
          onBlur?.(e);
        }}
        className={`peer text-input w-full ${showHint ? "text-transparent! focus:text-night!" : ""}`}
      />
      {showHint && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-4 flex items-center text-[1.0625rem] text-ink/75 peer-focus:hidden"
        >
          {placeholder}
        </span>
      )}
    </span>
  );
}
