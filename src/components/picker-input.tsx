import type { ComponentProps } from "react";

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
 */
export function PickerInput({ value, placeholder, className = "", ...input }: Props) {
  return (
    <span className={`relative block ${className}`}>
      <input
        {...input}
        value={value}
        className={`peer text-input w-full ${value ? "" : "text-transparent! focus:text-night!"}`}
      />
      {!value && (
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
