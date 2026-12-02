/**
 * Vorstandsbereich: Sitzung prüfen, Filter lesen, Meldungen laden und für
 * Anzeige und Export beschriften.
 */
import { and, eq, gte, lte, type SQL } from "drizzle-orm";
import { cookies } from "next/headers";
import { getDb } from "@/db";
import { reports } from "@/db/schema";
import { getDirection, getLine, getSchool, lineLabel, stopName } from "@/lib/data";
import { isIsoDate } from "@/lib/dates";
import {
  CHILDREN_COUNTS,
  INFO_SOURCES,
  PROBLEM_TYPES,
  ARRIVAL_DELAYS,
  SCHOOL_LEVELS,
  TICKET_TYPES,
  TRIP_TYPES,
  VEHICLE_DELAYS,
  type Option,
} from "@/lib/options";
import { appSecret } from "@/lib/server";
import { SESSION_COOKIE, readSession } from "@/lib/session";
import {
  germanDate,
  shortTime,
  toCsv,
  type Incident,
  type ReportRow,
} from "@/lib/stats";

/** Angemeldeter Benutzer oder null. */
export async function currentUser(): Promise<string | null> {
  const value = (await cookies()).get(SESSION_COOKIE)?.value;
  return readSession(appSecret(), value, Date.now());
}

export type Filters = {
  von?: string;
  bis?: string;
  /** Weg: 'to_school' oder 'from_school'. */
  weg?: string;
  linie?: string;
  schule?: string;
  problem?: string;
  haltestelle?: string;
  /** Nur Meldungen mit kostenfreiem Schülerticket (Beförderungspflicht). */
  pflicht: boolean;
};

type Params = Record<string, string | string[] | undefined> | URLSearchParams;

export function parseFilters(params: Params): Filters {
  const get = (key: string) => {
    const value =
      params instanceof URLSearchParams ? params.get(key) : params[key];
    const text = Array.isArray(value) ? value[0] : value;
    return text ? text.slice(0, 100) : undefined;
  };
  const date = (key: string) => {
    const value = get(key);
    return value && isIsoDate(value) ? value : undefined;
  };
  return {
    von: date("von"),
    bis: date("bis"),
    weg: TRIP_TYPES.some((t) => t.value === get("weg")) ? get("weg") : undefined,
    linie: get("linie"),
    schule: get("schule"),
    problem: get("problem"),
    haltestelle: get("haltestelle"),
    pflicht: get("pflicht") === "1",
  };
}

export function filtersToQuery(filters: Filters): string {
  const query = new URLSearchParams();
  for (const key of ["von", "bis", "weg", "linie", "schule", "problem", "haltestelle"] as const) {
    if (filters[key]) query.set(key, filters[key]);
  }
  if (filters.pflicht) query.set("pflicht", "1");
  return query.toString();
}

export async function loadReports(filters: Filters): Promise<ReportRow[]> {
  const where: SQL[] = [];
  if (filters.von) where.push(gte(reports.reportDate, filters.von));
  if (filters.bis) where.push(lte(reports.reportDate, filters.bis));
  if (filters.weg) where.push(eq(reports.tripType, filters.weg));
  if (filters.linie) where.push(eq(reports.lineId, filters.linie));
  if (filters.schule) where.push(eq(reports.schoolId, filters.schule));
  if (filters.problem) where.push(eq(reports.problemType, filters.problem));
  if (filters.haltestelle) {
    where.push(eq(reports.incidentStopId, filters.haltestelle));
  }
  if (filters.pflicht) where.push(eq(reports.ticketType, "free"));
  return getDb()
    .select({
      reportDate: reports.reportDate,
      tripType: reports.tripType,
      schoolId: reports.schoolId,
      schoolLevel: reports.schoolLevel,
      ticketType: reports.ticketType,
      childrenCount: reports.childrenCount,
      lineId: reports.lineId,
      directionId: reports.directionId,
      fromStopId: reports.fromStopId,
      toStopId: reports.toStopId,
      incidentStopId: reports.incidentStopId,
      scheduledTime: reports.scheduledTime,
      problemType: reports.problemType,
      vehicleDelay: reports.vehicleDelay,
      arrivalDelay: reports.arrivalDelay,
      infoSource: reports.infoSource,
      gtfsVersion: reports.gtfsVersion,
    })
    .from(reports)
    .where(and(...where))
    .orderBy(reports.reportDate, reports.scheduledTime);
}

// Klarnamen statt IDs. Unbekannte IDs (etwa aus einem älteren Fahrplanstand)
// bleiben als ID stehen, statt zu verschwinden.
const label = (options: readonly Option[], value: string | null) =>
  value === null ? "" : (options.find((o) => o.value === value)?.label ?? value);

export const names = {
  school: (id: string) => getSchool(id)?.name ?? id,
  line: (id: string) => {
    const line = getLine(id);
    return line ? lineLabel(line) : id;
  },
  direction: (lineId: string, id: string) =>
    getDirection(lineId, id)?.headsign ?? id,
  stop: stopName,
  problem: (value: string) => label(PROBLEM_TYPES, value),
  ticket: (value: string) => label(TICKET_TYPES, value),
  trip: (value: string) => label(TRIP_TYPES, value),
};

export function reportsCsv(rows: ReportRow[]): string {
  return toCsv(
    [
      "Datum",
      "Weg",
      "Schule",
      "Schulbereich",
      "Schülerticket",
      "Betroffene Kinder",
      "Linie",
      "Richtung",
      "Einstiegshaltestelle",
      "Zielhaltestelle",
      "Problem-Haltestelle",
      "Planmäßige Abfahrt",
      "Problem",
      "Verspätung Fahrzeug",
      "Später angekommen",
      "Information",
      "Fahrplanstand",
    ],
    rows.map((r) => [
      germanDate(r.reportDate),
      names.trip(r.tripType),
      names.school(r.schoolId),
      label(SCHOOL_LEVELS, r.schoolLevel),
      names.ticket(r.ticketType),
      label(CHILDREN_COUNTS, r.childrenCount),
      names.line(r.lineId),
      names.direction(r.lineId, r.directionId),
      names.stop(r.fromStopId),
      names.stop(r.toStopId),
      names.stop(r.incidentStopId),
      shortTime(r.scheduledTime),
      names.problem(r.problemType),
      label(VEHICLE_DELAYS, r.vehicleDelay),
      label(ARRIVAL_DELAYS, r.arrivalDelay),
      label(INFO_SOURCES, r.infoSource),
      r.gtfsVersion,
    ]),
  );
}

export function incidentsCsv(incidents: Incident[]): string {
  return toCsv(
    [
      "Datum",
      "Weg",
      "Linie",
      "Richtung",
      "Haltestelle",
      "Planmäßige Abfahrt",
      "Anzahl Meldungen",
      "Betroffene Kinder (mindestens)",
      "davon Meldungen mit kostenfreiem Schülerticket",
      "Problemarten",
    ],
    incidents.map((i) => [
      germanDate(i.reportDate),
      i.tripTypes.map(names.trip).join(", "),
      names.line(i.lineId),
      names.direction(i.lineId, i.directionId),
      names.stop(i.incidentStopId),
      i.scheduledTime,
      i.reports,
      i.children,
      i.freeTicketReports,
      i.problemTypes.map(names.problem).join(", "),
    ]),
  );
}
