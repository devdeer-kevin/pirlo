/**
 * Validierung einer Meldung. Dasselbe Schema gilt für Client und Server.
 * Alle Werte sind Schlüssel aus festen Listen, alles andere wird abgelehnt.
 */
import { z } from "zod";
import { getDirection, getLine, getSchool } from "./data";
import { isValidReportDate } from "./dates";
import {
  CHILDREN_COUNTS,
  INFO_SOURCES,
  PROBLEM_TYPES,
  ARRIVAL_DELAYS,
  SCHOOL_LEVELS,
  TICKET_TYPES,
  TRIP_TYPES,
  VEHICLE_DELAYS,
  valuesOf,
} from "./options";

/** `today` ist das heutige Datum in Europe/Berlin (siehe berlinToday). */
export function createReportSchema(today: string) {
  return z
    .object({
      reportDate: z.string(),
      tripType: z.enum(valuesOf(TRIP_TYPES)),
      schoolId: z.string(),
      schoolLevel: z.enum(valuesOf(SCHOOL_LEVELS)),
      ticketType: z.enum(valuesOf(TICKET_TYPES)),
      childrenCount: z.enum(valuesOf(CHILDREN_COUNTS)),
      lineId: z.string(),
      directionId: z.string(),
      fromStopId: z.string(),
      toStopId: z.string(),
      incidentStopId: z.string(),
      scheduledTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
      problemType: z.enum(valuesOf(PROBLEM_TYPES)),
      vehicleDelay: z.enum(valuesOf(VEHICLE_DELAYS)).nullable(),
      arrivalDelay: z.enum(valuesOf(ARRIVAL_DELAYS)),
      infoSource: z.enum(valuesOf(INFO_SOURCES)).nullable(),
      privacyAcknowledged: z.literal(true),
    })
    .superRefine((v, ctx) => {
      const issue = (path: keyof typeof v) =>
        ctx.addIssue({ code: "custom", path: [path], message: "invalid" });

      if (!isValidReportDate(v.reportDate, today)) issue("reportDate");

      const school = getSchool(v.schoolId);
      if (!school) {
        issue("schoolId");
      } else if (school.level !== "both" && school.level !== v.schoolLevel) {
        issue("schoolLevel");
      }

      const direction = getDirection(v.lineId, v.directionId);
      if (!direction) {
        issue(getLine(v.lineId) ? "directionId" : "lineId");
      } else {
        const from = direction.stopIds.indexOf(v.fromStopId);
        const to = direction.stopIds.indexOf(v.toStopId);
        if (from === -1) issue("fromStopId");
        // Die Zielhaltestelle liegt in Fahrtrichtung nach dem Einstieg.
        if (to === -1 || (from !== -1 && to <= from)) issue("toStopId");
        if (!direction.stopIds.includes(v.incidentStopId)) {
          issue("incidentStopId");
        }
      }

      // Die Verspätung des Fahrzeugs gibt es nur bei "Fahrzeug verspätet".
      if ((v.problemType === "delayed") !== (v.vehicleDelay !== null)) {
        issue("vehicleDelay");
      }
    });
}

export type Report = z.infer<ReturnType<typeof createReportSchema>>;
export type ReportField = keyof Report;

/** Formularzustand: wie eine Meldung, aber noch mit Lücken. */
export type ReportDraft = {
  [K in ReportField]: K extends "privacyAcknowledged" ? boolean : Report[K] | null;
};
