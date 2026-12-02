import assert from "node:assert/strict";
import { test } from "node:test";
import { countBy, germanDate, toCsv, toIncidents, type ReportRow } from "./stats.ts";

function row(patch: Partial<ReportRow> = {}): ReportRow {
  return {
    reportDate: "2026-12-01",
    tripType: "to_school",
    schoolId: "schule-a",
    schoolLevel: "secondary",
    ticketType: "free",
    childrenCount: "1",
    lineId: "tram-2",
    directionId: "tram-2:nord",
    fromStopId: "skl",
    toStopId: "domplatz",
    incidentStopId: "skl",
    scheduledTime: "07:12:00",
    problemType: "cancelled",
    vehicleDelay: null,
    arrivalDelay: "up_to_15",
    infoSource: null,
    gtfsVersion: "test",
    ...patch,
  };
}

test("toIncidents fasst Meldungen zum selben Vorfall zusammen", () => {
  const incidents = toIncidents([
    row(),
    row({ schoolId: "schule-b", childrenCount: "2", ticketType: "nine_euro", problemType: "too_full" }),
    row({ childrenCount: "3plus", tripType: "from_school" }),
    row({ scheduledTime: "07:22:00" }),
    row({ reportDate: "2026-11-30" }),
    row({ incidentStopId: "domplatz" }),
  ]);
  assert.equal(incidents.length, 4);
  const main = incidents.find((i) => i.reports === 3)!;
  assert.equal(main.children, 6);
  assert.equal(main.freeTicketReports, 2);
  assert.deepEqual(main.problemTypes, ["cancelled", "too_full"]);
  // Der Weg gehört nicht zur Vorfall-Definition, er wird nur mitgeführt.
  assert.deepEqual(main.tripTypes, ["to_school", "from_school"]);
  assert.equal(main.scheduledTime, "07:12");
  // Neueste zuerst
  assert.equal(incidents.at(-1)!.reportDate, "2026-11-30");
});

test("countBy zählt Meldungen und Vorfälle getrennt", () => {
  const counts = countBy(
    [row(), row(), row({ scheduledTime: "07:22:00" }), row({ lineId: "bus-52", directionId: "bus-52:x" })],
    (r) => r.lineId,
  );
  assert.deepEqual(counts, [
    { id: "tram-2", reports: 3, incidents: 2 },
    { id: "bus-52", reports: 1, incidents: 1 },
  ]);
});

test("toCsv: BOM, Semikolon, Anführungszeichen, Formelschutz", () => {
  const csv = toCsv(["Schule", "Anzahl"], [
    ['IGS „Willy Brandt“; Standort "West"', 2],
    ["=SUMME(A1)", 1],
  ]);
  assert.ok(csv.startsWith("﻿Schule;Anzahl\r\n"));
  assert.ok(csv.includes('"IGS „Willy Brandt“; Standort ""West""";2\r\n'));
  assert.ok(csv.includes("'=SUMME(A1);1\r\n"));
});

test("germanDate", () => {
  assert.equal(germanDate("2026-12-01"), "01.12.2026");
});
