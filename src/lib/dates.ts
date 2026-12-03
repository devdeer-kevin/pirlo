/**
 * Datumslogik für das Meldeformular.
 *
 * Alle Berechnungen laufen in der Zeitzone Europe/Berlin, nie in UTC.
 * Ein Datum ist immer ein ISO-String "YYYY-MM-DD" ohne Uhrzeit. Gerechnet
 * wird auf UTC-Mitternacht dieses Kalendertags, damit Sommerzeit-Wechsel
 * keine Rolle spielen. Client und Server nutzen dieselben Funktionen.
 */

// Mit Dateiendung, damit der Node-Testrunner die Datei ohne Bundler findet.
import { earliestReportDate } from "./retention.ts";

export const TIME_ZONE = "Europe/Berlin";

const DAY_MS = 24 * 60 * 60 * 1000;
const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

const berlinParts = new Intl.DateTimeFormat("en-GB", {
  timeZone: TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

const weekdayLong = new Intl.DateTimeFormat("de-DE", {
  timeZone: "UTC",
  weekday: "long",
});

const weekdayShort = new Intl.DateTimeFormat("de-DE", {
  timeZone: "UTC",
  weekday: "short",
});

/** Heutiges Kalenderdatum in Berlin. */
export function berlinToday(now: Date = new Date()): string {
  const parts = berlinParts.formatToParts(now);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

function toUtcMs(iso: string): number | null {
  const m = ISO_DATE.exec(iso);
  if (!m) return null;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const ms = Date.UTC(y, mo - 1, d);
  const check = new Date(ms);
  // Ungültige Tage wie 2026-02-31 würden sonst stillschweigend überlaufen.
  if (
    check.getUTCFullYear() !== y ||
    check.getUTCMonth() !== mo - 1 ||
    check.getUTCDate() !== d
  ) {
    return null;
  }
  return ms;
}

function fromUtcMs(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10);
}

export function isIsoDate(iso: string): boolean {
  return toUtcMs(iso) !== null;
}

export function addDays(iso: string, days: number): string {
  const ms = toUtcMs(iso);
  if (ms === null) throw new Error(`Ungültiges Datum: ${iso}`);
  return fromUtcMs(ms + days * DAY_MS);
}

/** Montag bis Freitag. */
export function isWeekday(iso: string): boolean {
  const ms = toUtcMs(iso);
  if (ms === null) return false;
  const day = new Date(ms).getUTCDay();
  return day >= 1 && day <= 5;
}

/** Letzter Werktag Mo bis Fr vor heute. */
export function lastSchoolDay(today: string): string {
  let day = addDays(today, -1);
  while (!isWeekday(day)) day = addDays(day, -1);
  return day;
}

/**
 * Regeln für ein Meldedatum: echter Kalendertag, Mo bis Fr, nicht in der
 * Zukunft und nicht vor dem frühesten zulässigen Tag (earliestReportDate:
 * der 1. August des laufenden Schuljahres, bis Ende Juli 2027 der
 * 1. Januar 2026).
 * Client und Server prüfen mit derselben Funktion.
 */
export function isValidReportDate(iso: string, today: string): boolean {
  if (!isIsoDate(iso) || !isIsoDate(today)) return false;
  if (!isWeekday(iso)) return false;
  // ISO-Strings lassen sich lexikografisch vergleichen.
  return iso <= today && iso >= earliestReportDate(today);
}

/** "Freitag" */
export function weekdayName(iso: string): string {
  const ms = toUtcMs(iso);
  if (ms === null) return "";
  return weekdayLong.format(new Date(ms));
}

/** "Fr., 27.11.2026", für frei gewählte Tage, die länger zurückliegen können. */
export function formatWithYear(iso: string): string {
  const short = formatShort(iso);
  return short ? `${short}${iso.slice(0, 4)}` : "";
}

/** "Fr., 27.11." */
export function formatShort(iso: string): string {
  const ms = toUtcMs(iso);
  if (ms === null) return "";
  const date = new Date(ms);
  const wd = weekdayShort.format(date).replace(/\.$/, "");
  const dd = String(date.getUTCDate()).padStart(2, "0");
  const mm = String(date.getUTCMonth() + 1).padStart(2, "0");
  return `${wd}., ${dd}.${mm}.`;
}

/**
 * Beschriftung für den Button "Letzter Schultag": "Gestern", wenn heute ein
 * Werktag ist und der letzte Schultag direkt davor liegt, sonst der Name des
 * Wochentags (montags also "Freitag").
 */
export function lastSchoolDayLabel(today: string): string {
  const last = lastSchoolDay(today);
  if (isWeekday(today) && last === addDays(today, -1)) return "Gestern";
  return weekdayName(last);
}
