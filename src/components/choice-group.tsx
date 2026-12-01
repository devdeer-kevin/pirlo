import type { Option } from "@/lib/options";

type Props<V extends string> = {
  /** Eindeutiger Name der Radiogruppe, zugleich Anker für Fehlermeldungen. */
  name: string;
  legend: string;
  hint?: string;
  options: readonly Option<V>[];
  value: V | null;
  onChange: (value: V) => void;
  error?: string;
  optional?: boolean;
  /** Bei optionalen Feldern: Auswahl wieder entfernen. */
  onClear?: () => void;
  /**
   * "chips": Pillen nebeneinander, für kurze Beschriftungen.
   * "stack": Zeilen untereinander mit Auswahlpunkt, für lange Beschriftungen.
   * "tiles": gleich breite Kacheln mit Unterzeile.
   */
  layout?: "chips" | "stack" | "tiles";
};

const BASE =
  "cursor-pointer border-[1.5px] border-line bg-white text-night transition-colors hover:border-night hover:bg-lavender/60 has-checked:border-night has-checked:bg-night has-checked:text-white has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-night";

const OPTION = {
  chips: "inline-flex min-h-11 items-center justify-center rounded-full px-5 py-2",
  stack: "flex min-h-12 items-center gap-3 rounded-xl px-4 py-2.5",
  tiles:
    "flex min-h-16 flex-col items-center justify-center rounded-xl px-1 py-2 text-center",
};

/**
 * Auswahl mit großen Buttons. Technisch eine Radiogruppe, damit Tastatur
 * und Screenreader ohne Zusatzlogik funktionieren.
 */
export function ChoiceGroup<V extends string>({
  name,
  legend,
  hint,
  options,
  value,
  onChange,
  error,
  optional,
  onClear,
  layout = "chips",
}: Props<V>) {
  const hintId = hint ? `${name}-hint` : undefined;
  const errorId = error ? `${name}-error` : undefined;

  const container =
    layout === "stack"
      ? "flex flex-col gap-2"
      : layout === "tiles"
        ? `grid gap-2 ${options.length === 2 ? "grid-cols-2" : "grid-cols-3"}`
        : "flex flex-wrap gap-2";

  return (
    <fieldset
      id={`field-${name}`}
      className="min-w-0 scroll-mt-4"
      aria-describedby={[hintId, errorId].filter(Boolean).join(" ") || undefined}
    >
      <legend className="field-label">
        {legend}
        {optional && (
          <span className="font-normal text-ink/75"> (optional)</span>
        )}
      </legend>
      {hint && (
        <p id={hintId} className="field-hint">
          {hint}
        </p>
      )}
      <div className={`mt-3 ${container}`}>
        {options.map((option) => (
          <label key={option.value} className={`${BASE} ${OPTION[layout]}`}>
            <input
              type="radio"
              className="peer sr-only"
              name={name}
              value={option.value}
              checked={value === option.value}
              onChange={() => onChange(option.value)}
            />
            {layout === "stack" && (
              <span
                aria-hidden="true"
                className="size-5 shrink-0 rounded-full border-[1.5px] border-line bg-white peer-checked:border-[6px] peer-checked:border-mint"
              />
            )}
            <span className="min-w-0">
              <span
                className={
                  layout === "tiles"
                    ? "block text-[0.9375rem] font-bold whitespace-nowrap"
                    : "block"
                }
              >
                {option.label}
              </span>
              {option.hint && (
                <span
                  className={`block leading-snug opacity-80 ${layout === "tiles" ? "text-xs" : "text-sm"}`}
                >
                  {option.hint}
                </span>
              )}
            </span>
          </label>
        ))}
      </div>
      {optional && onClear && value !== null && (
        <button type="button" onClick={onClear} className="text-link mt-3 text-sm">
          Auswahl entfernen
        </button>
      )}
      {error && (
        <p id={errorId} className="field-error">
          {error}
        </p>
      )}
    </fieldset>
  );
}
