import assert from "node:assert/strict";
import { test } from "node:test";
import {
  earliestReportDate,
  reportRetention,
  retentionNotice,
} from "./retention.ts";

test("Stichtag am 31. Juli: das laufende Schuljahr bleibt noch", () => {
  assert.deepEqual(reportRetention("2027-07-31"), {
    deleteThrough: "2026-07-31",
    nextDeletion: "2027-08-01",
    daysUntilNext: 1,
  });
});

test("Stichtag am 1. August: alles bis zum 31. Juli desselben Jahres", () => {
  assert.deepEqual(reportRetention("2027-08-01"), {
    deleteThrough: "2027-07-31",
    nextDeletion: "2027-08-01",
    daysUntilNext: 0,
  });
});

test("Stichtag nach dem 1. August: nächste Löschung im Folgejahr", () => {
  assert.deepEqual(reportRetention("2027-08-02"), {
    deleteThrough: "2027-07-31",
    nextDeletion: "2028-08-01",
    // 2028 ist ein Schaltjahr.
    daysUntilNext: 365,
  });
});

test("Stichtag über den Jahreswechsel bleibt gleich", () => {
  const silvester = reportRetention("2026-12-31");
  const neujahr = reportRetention("2027-01-01");
  assert.equal(silvester.deleteThrough, "2026-07-31");
  assert.equal(neujahr.deleteThrough, "2026-07-31");
  assert.equal(silvester.nextDeletion, "2027-08-01");
  assert.equal(neujahr.nextDeletion, "2027-08-01");
  assert.equal(silvester.daysUntilNext, 213);
  assert.equal(neujahr.daysUntilNext, 212);
});

test("Ungültiges Datum wird abgelehnt", () => {
  assert.throws(() => reportRetention("01.08.2027"));
});

test("Anzeige: 31. Juli heißt morgen und ist hervorgehoben", () => {
  assert.deepEqual(retentionNotice("2027-07-31"), {
    text: "Löschung der Meldungen morgen (am 1. August 2027). Auswertung für das Schuljahr vorher exportieren.",
    urgent: true,
  });
});

test("Anzeige: 1. August heißt heute", () => {
  assert.deepEqual(retentionNotice("2027-08-01"), {
    text: "Löschung der Meldungen heute (am 1. August 2027). Auswertung für das Schuljahr vorher exportieren.",
    urgent: true,
  });
});

test("Anzeige: Jahreswechsel zählt bis zum nächsten 1. August", () => {
  assert.deepEqual(retentionNotice("2026-12-31"), {
    text: "Löschung der Meldungen in 213 Tagen (am 1. August 2027).",
    urgent: false,
  });
  assert.deepEqual(retentionNotice("2027-01-01"), {
    text: "Löschung der Meldungen in 212 Tagen (am 1. August 2027).",
    urgent: false,
  });
});

test("Anzeige: Hervorhebung ab 30 Tagen", () => {
  assert.equal(retentionNotice("2027-07-01").urgent, false); // 31 Tage
  assert.equal(retentionNotice("2027-07-02").urgent, true); // 30 Tage
  assert.equal(
    retentionNotice("2027-07-02").text,
    "Löschung der Meldungen in 30 Tagen (am 1. August 2027). Auswertung für das Schuljahr vorher exportieren.",
  );
  assert.equal(
    retentionNotice("2027-08-02").text,
    "Löschung der Meldungen in 365 Tagen (am 1. August 2028).",
  );
});

test("Frühester Meldetag: am 1. August gilt die Schuljahresgrenze", () => {
  // Heute minus 14 Tage wäre der 18. Juli, also im abgelaufenen Schuljahr.
  assert.equal(earliestReportDate("2027-08-01"), "2027-08-01");
});

test("Frühester Meldetag: am 14. August gilt noch die Schuljahresgrenze", () => {
  // Heute minus 14 Tage wäre der 31. Juli.
  assert.equal(earliestReportDate("2027-08-14"), "2027-08-01");
  assert.equal(earliestReportDate("2027-08-15"), "2027-08-01");
  // Ab dem 16. August greift die 14-Tage-Grenze.
  assert.equal(earliestReportDate("2027-08-16"), "2027-08-02");
});

test("Frühester Meldetag: sonst heute minus 14 Tage", () => {
  assert.equal(earliestReportDate("2026-12-02"), "2026-11-18");
  assert.equal(earliestReportDate("2027-01-05"), "2026-12-22");
  // Am 31. Juli zählt noch das laufende Schuljahr.
  assert.equal(earliestReportDate("2027-07-31"), "2027-07-17");
});
