/**
 * Auswertung der Meldungen für den Vorstandsbereich. Reine Funktionen ohne
 * Datenbank und ohne Namensauflösung, damit sie sich testen lassen.
 */

export type ReportRow = {
  reportDate: string;
  tripType: string;
  schoolId: string;
  schoolLevel: string;
  ticketType: string;
  childrenCount: string;
  lineId: string;
  directionId: string;
  fromStopId: string;
  toStopId: string;
  incidentStopId: string;
  scheduledTime: string;
  problemType: string;
  vehicleDelay: string | null;
  arrivalDelay: string;
  infoSource: string | null;
  gtfsVersion: string;
};

/**
 * Ein Vorfall ist die Gruppe aller Meldungen mit gleicher Linie, Richtung,
 * Problem-Haltestelle, Datum und Soll-Abfahrt. Weil die Meldungen anonym
 * sind, kann derselbe Vorfall mehrfach gemeldet werden.
 */
export type Incident = {
  key: string;
  reportDate: string;
  lineId: string;
  directionId: string;
  incidentStopId: string;
  scheduledTime: string;
  reports: number;
  /** Summe der betroffenen Kinder. "3 oder mehr" zählt als 3. */
  children: number;
  freeTicketReports: number;
  problemTypes: string[];
  /** Wege, die in den Meldungen dieses Vorfalls vorkommen. */
  tripTypes: string[];
};

/** "07:12:00" aus Postgres wird zu "07:12". */
export function shortTime(time: string): string {
  return time.slice(0, 5);
}

export function childrenOf(row: Pick<ReportRow, "childrenCount">): number {
  return row.childrenCount === "3plus" ? 3 : Number(row.childrenCount) || 1;
}

export function incidentKey(row: ReportRow): string {
  return [
    row.reportDate,
    row.lineId,
    row.directionId,
    row.incidentStopId,
    shortTime(row.scheduledTime),
  ].join("|");
}

/** Vorfälle, neueste zuerst, bei gleichem Tag nach Abfahrt. */
export function toIncidents(rows: ReportRow[]): Incident[] {
  const map = new Map<string, Incident>();
  for (const row of rows) {
    const key = incidentKey(row);
    let incident = map.get(key);
    if (!incident) {
      incident = {
        key,
        reportDate: row.reportDate,
        lineId: row.lineId,
        directionId: row.directionId,
        incidentStopId: row.incidentStopId,
        scheduledTime: shortTime(row.scheduledTime),
        reports: 0,
        children: 0,
        freeTicketReports: 0,
        problemTypes: [],
        tripTypes: [],
      };
      map.set(key, incident);
    }
    incident.reports++;
    incident.children += childrenOf(row);
    if (row.ticketType === "free") incident.freeTicketReports++;
    if (!incident.problemTypes.includes(row.problemType)) {
      incident.problemTypes.push(row.problemType);
    }
    if (!incident.tripTypes.includes(row.tripType)) {
      incident.tripTypes.push(row.tripType);
    }
  }
  return [...map.values()].sort(
    (a, b) =>
      b.reportDate.localeCompare(a.reportDate) ||
      a.scheduledTime.localeCompare(b.scheduledTime) ||
      a.key.localeCompare(b.key),
  );
}

export type GroupCount = { id: string; reports: number; incidents: number };

/**
 * Zählt Meldungen und Vorfälle je Ausprägung, häufigste zuerst. Ein Vorfall
 * zählt bei jeder Ausprägung mit, die in seinen Meldungen vorkommt.
 */
export function countBy(
  rows: ReportRow[],
  pick: (row: ReportRow) => string,
): GroupCount[] {
  const reports = new Map<string, number>();
  const incidents = new Map<string, Set<string>>();
  for (const row of rows) {
    const id = pick(row);
    reports.set(id, (reports.get(id) ?? 0) + 1);
    let set = incidents.get(id);
    if (!set) incidents.set(id, (set = new Set()));
    set.add(incidentKey(row));
  }
  return [...reports]
    .map(([id, count]) => ({ id, reports: count, incidents: incidents.get(id)!.size }))
    .sort((a, b) => b.reports - a.reports || a.id.localeCompare(b.id));
}

/**
 * CSV für Excel: Semikolon als Trennzeichen, UTF-8 mit BOM, CRLF.
 * Werte, die Excel als Formel lesen würde, bekommen ein Hochkomma voran.
 */
export function toCsv(header: string[], rows: (string | number)[][]): string {
  const cell = (value: string | number) => {
    let text = String(value);
    if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
    return /[";\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
  };
  const lines = [header, ...rows].map((row) => row.map(cell).join(";"));
  return "﻿" + lines.join("\r\n") + "\r\n";
}

/** "2026-12-01" wird zu "01.12.2026". */
export function germanDate(iso: string): string {
  const [y, m, d] = iso.split("-");
  return y && m && d ? `${d}.${m}.${y}` : iso;
}
