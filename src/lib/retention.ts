/**
 * Löschfrist für Meldungen: Ein Schuljahr endet am 31. Juli. Ab dem
 * 1. August werden alle Meldungen mit einem Datum bis zum 31. Juli desselben
 * Jahres gelöscht.
 *
 * Ausnahme zum Start: Gemeldet werden kann ab dem 1. Januar 2026. Der erste
 * Zeitraum reicht deshalb vom 1. Januar 2026 bis zum 31. Juli 2027 und wird
 * erstmals am 1. August 2027 gelöscht. Vorher löscht der Cron keine Meldung.
 *
 * Reine Funktionen. `today` ist das heutige Datum in Europe/Berlin als
 * "YYYY-MM-DD" (siehe berlinToday). Der Löschlauf und die Anzeige im
 * Vorstandsbereich nutzen beide `reportRetention`, damit der Stichtag nur an
 * einer Stelle berechnet wird.
 */

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;
const DAY_MS = 24 * 60 * 60 * 1000;

function toUtcMs(iso: string): number {
  const m = ISO_DATE.exec(iso);
  if (!m) throw new Error(`Ungültiges Datum: ${iso}`);
  return Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
}

function isoDay(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10);
}

export type ReportRetention = {
  /**
   * Stichtag des Löschlaufs: Meldungen mit report_date bis einschließlich
   * diesem Tag gehören zu einem abgelaufenen Schuljahr.
   */
  deleteThrough: string;
  /** Der nächste 1. August, heute eingeschlossen. */
  nextDeletion: string;
  /** Tage bis dahin, 0 am 1. August selbst. */
  daysUntilNext: number;
};

/** Frühester Tag, für den überhaupt gemeldet werden kann. */
export const FIRST_REPORT_DATE = "2026-01-01";

/** Erster Löschlauf. Er löscht den ersten Zeitraum ab FIRST_REPORT_DATE. */
export const FIRST_DELETION = "2027-08-01";

export function reportRetention(today: string): ReportRetention {
  const todayMs = toUtcMs(today);
  if (today < FIRST_DELETION) {
    // Bis zum ersten Löschlauf: nichts löschen. Der Stichtag liegt vor dem
    // frühesten Meldetag und trifft damit keine Meldung.
    return {
      deleteThrough: isoDay(toUtcMs(FIRST_REPORT_DATE) - DAY_MS),
      nextDeletion: FIRST_DELETION,
      daysUntilNext: Math.round((toUtcMs(FIRST_DELETION) - todayMs) / DAY_MS),
    };
  }
  const year = Number(today.slice(0, 4));
  const thisAugust = `${year}-08-01`;
  // ISO-Strings lassen sich lexikografisch vergleichen.
  const deleteThrough =
    today >= thisAugust ? `${year}-07-31` : `${year - 1}-07-31`;
  const nextDeletion = today <= thisAugust ? thisAugust : `${year + 1}-08-01`;
  return {
    deleteThrough,
    nextDeletion,
    daysUntilNext: Math.round((toUtcMs(nextDeletion) - todayMs) / DAY_MS),
  };
}

/**
 * Frühester zulässiger Tag für eine Meldung: der Tag nach dem Stichtag des
 * Löschlaufs, also der 1. August des laufenden Schuljahres, bis zum ersten
 * Löschlauf FIRST_REPORT_DATE. So nimmt das Formular nie einen Tag an, den
 * der Cron gleich wieder löscht.
 */
export function earliestReportDate(today: string): string {
  const afterDeletion = isoDay(
    toUtcMs(reportRetention(today).deleteThrough) + DAY_MS,
  );
  // ISO-Strings lassen sich lexikografisch vergleichen.
  return afterDeletion > FIRST_REPORT_DATE ? afterDeletion : FIRST_REPORT_DATE;
}

/** Ab so wenigen Tagen wird die Anzeige hervorgehoben. */
export const RETENTION_WARNING_DAYS = 30;

export type RetentionNotice = {
  text: string;
  /** true bei RETENTION_WARNING_DAYS Tagen oder weniger. */
  urgent: boolean;
};

/** Text der Anzeige im Vorstandsbereich. */
export function retentionNotice(today: string): RetentionNotice {
  const { nextDeletion, daysUntilNext } = reportRetention(today);
  const when =
    daysUntilNext === 0
      ? "heute"
      : daysUntilNext === 1
        ? "morgen"
        : `in ${daysUntilNext} Tagen`;
  const urgent = daysUntilNext <= RETENTION_WARNING_DAYS;
  const text = `Löschung der Meldungen ${when} (am 1. August ${nextDeletion.slice(0, 4)}).`;
  return {
    text: urgent
      ? `${text} Auswertung für das Schuljahr vorher exportieren.`
      : text,
    urgent,
  };
}
