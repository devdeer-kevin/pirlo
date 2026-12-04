"use client";

import {
  useEffect,
  useRef,
  useState,
  type ComponentProps,
  type SyntheticEvent,
} from "react";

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
 * und der native Platzhalter wird ausgeblendet (`picker-input-empty`).
 *
 * Der Hinweis verschwindet, sobald das Feld den Fokus hat oder nur teilweise
 * ausgefüllt ist (der Wert bleibt dann leer, der Browser meldet `badInput`).
 *
 * Safari löst beim Klick in ein Uhrzeit- oder Datumsfeld nur `focus` und
 * `blur` aus, nicht `focusin` und `focusout`. Darauf hören aber `onFocus`
 * und `onBlur` von React, und auch CSS `:focus` griff dort nicht
 * zuverlässig. Der Fokus wird deshalb über native Listener verfolgt.
 */
export function PickerInput({
  value,
  placeholder,
  className = "",
  onInput,
  onKeyUp,
  ...input
}: Props) {
  const ref = useRef<HTMLInputElement>(null);
  const [focused, setFocused] = useState(false);
  const [incomplete, setIncomplete] = useState(false);
  const showHint = !value && !focused && !incomplete;

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const handleFocus = () => setFocused(true);
    const handleBlur = () => {
      setFocused(false);
      setIncomplete(el.validity.badInput);
    };
    el.addEventListener("focus", handleFocus);
    el.addEventListener("blur", handleBlur);
    if (document.activeElement === el) setFocused(true);
    return () => {
      el.removeEventListener("focus", handleFocus);
      el.removeEventListener("blur", handleBlur);
    };
  }, []);

  const check = (e: SyntheticEvent<HTMLInputElement>) =>
    setIncomplete(e.currentTarget.validity.badInput);

  return (
    <span className={`relative block ${className}`}>
      <input
        {...input}
        ref={ref}
        value={value}
        onInput={(e) => {
          check(e);
          onInput?.(e);
        }}
        onKeyUp={(e) => {
          check(e);
          onKeyUp?.(e);
        }}
        className={`text-input w-full ${showHint ? "picker-input-empty" : ""}`}
      />
      {showHint && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-4 flex items-center text-[1.0625rem] text-ink/75"
        >
          {placeholder}
        </span>
      )}
    </span>
  );
}
