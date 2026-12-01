"use client";

import { useId, useRef, useState } from "react";

export type SelectOption = { value: string; label: string };

type Props = {
  /** Feldname, zugleich Anker für Fehlermeldungen. */
  name: string;
  label: string;
  hint?: string;
  placeholder: string;
  options: SelectOption[];
  value: string | null;
  onChange: (value: string) => void;
  error?: string;
  /** Wenn gesetzt, ist das Feld gesperrt und zeigt diesen Hinweis. */
  disabledHint?: string;
};

/** Ab so vielen Einträgen gibt es ein Suchfeld. */
const SEARCH_THRESHOLD = 8;

function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/ß/g, "ss")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "");
}

/**
 * Durchsuchbare Auswahl für lange Listen (Schulen, Linien, Haltestellen).
 * Zugeklappt ein großer Button mit dem gewählten Wert, aufgeklappt eine
 * Suche mit Trefferliste direkt im Seitenfluss. Das funktioniert auf dem
 * Handy besser als ein schwebendes Dropdown.
 */
export function SearchableSelect({
  name,
  label,
  hint,
  placeholder,
  options,
  value,
  onChange,
  error,
  disabledHint,
}: Props) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const toggleRef = useRef<HTMLButtonElement>(null);
  const id = useId();
  const labelId = `${id}-label`;
  const listId = `${id}-list`;
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;

  const disabled = disabledHint !== undefined;
  const selected = options.find((o) => o.value === value);
  const showSearch = options.length > SEARCH_THRESHOLD;
  const needle = normalize(query.trim());
  const matches = needle
    ? options.filter((o) => normalize(o.label).includes(needle))
    : options;

  function close() {
    setOpen(false);
    setQuery("");
    toggleRef.current?.focus();
  }

  function choose(next: string) {
    onChange(next);
    close();
  }

  return (
    <div
      id={`field-${name}`}
      className="scroll-mt-4"
      onKeyDown={(e) => {
        if (e.key === "Escape" && open) {
          e.stopPropagation();
          close();
        }
      }}
    >
      <p id={labelId} className="field-label">
        {label}
      </p>
      {hint && (
        <p id={hintId} className="field-hint">
          {hint}
        </p>
      )}

      <button
        ref={toggleRef}
        type="button"
        disabled={disabled}
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-labelledby={`${labelId} ${id}-value`}
        aria-describedby={[hintId, errorId].filter(Boolean).join(" ") || undefined}
        onClick={() => (open ? close() : setOpen(true))}
        className={`mt-3 flex min-h-12 w-full items-center justify-between gap-3 rounded-xl border-[1.5px] px-4 py-2 text-left transition-colors ${
          disabled
            ? "cursor-not-allowed border-lavender bg-lavender/40 text-ink/70"
            : open
              ? "cursor-pointer border-night bg-white"
              : "cursor-pointer border-line bg-white hover:border-night"
        }`}
      >
        <span
          id={`${id}-value`}
          className={
            disabled
              ? "text-[0.9375rem]"
              : selected
                ? "font-bold text-night"
                : "text-ink/75"
          }
        >
          {disabled ? disabledHint : (selected?.label ?? placeholder)}
        </span>
        {!disabled && (
          <svg
            aria-hidden="true"
            viewBox="0 0 20 20"
            className={`size-5 shrink-0 text-night transition-transform ${open ? "rotate-180" : ""}`}
          >
            <path
              d="M5 7.5l5 5 5-5"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        )}
      </button>

      {open && (
        <div className="mt-2 overflow-hidden rounded-xl border border-lavender bg-white shadow-pop">
          {showSearch && (
            <div className="border-b border-lavender p-2">
              <input
                type="search"
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                aria-label={`${label} durchsuchen`}
                placeholder="Suchen"
                autoComplete="off"
                autoCorrect="off"
                spellCheck={false}
                enterKeyHint="search"
                className="text-input w-full rounded-full! placeholder:text-ink/70"
              />
            </div>
          )}
          <ul
            id={listId}
            aria-labelledby={labelId}
            className="max-h-72 divide-y divide-lavender overflow-y-auto overscroll-contain"
          >
            {matches.map((option) => (
              <li key={option.value}>
                <button
                  type="button"
                  aria-pressed={option.value === value}
                  onClick={() => choose(option.value)}
                  className={`flex min-h-12 w-full cursor-pointer items-center gap-3 px-4 py-2 text-left text-night -outline-offset-2 hover:bg-lavender/60 ${
                    option.value === value ? "bg-lavender font-bold" : ""
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`size-2 shrink-0 rounded-full ${
                      option.value === value ? "bg-mint" : "bg-transparent"
                    }`}
                  />
                  {option.label}
                </button>
              </li>
            ))}
          </ul>
          {(matches.length === 0 || needle) && (
            <p className="field-hint mt-0! border-t border-lavender px-4 py-2" role="status">
              {matches.length === 0
                ? "Keine Treffer. Bitte prüfen Sie die Schreibweise."
                : `${matches.length} Treffer`}
            </p>
          )}
        </div>
      )}

      {error && (
        <p id={errorId} className="field-error">
          {error}
        </p>
      )}
    </div>
  );
}
