import assert from "node:assert/strict";
import { test } from "node:test";
import {
  addDays,
  berlinToday,
  formatShort,
  formatWithYear,
  isValidReportDate,
  isWeekday,
  lastSchoolDay,
  lastSchoolDayLabel,
} from "./dates.ts";

test("berlinToday rechnet in Europe/Berlin, nicht in UTC", () => {
  // 23:30 UTC am 30.11. ist in Berlin (UTC+1) schon der 1.12.
  assert.equal(berlinToday(new Date("2026-11-30T23:30:00Z")), "2026-12-01");
  // Sommerzeit (UTC+2): 22:30 UTC am 30.6. ist in Berlin der 1.7.
  assert.equal(berlinToday(new Date("2026-06-30T22:30:00Z")), "2026-07-01");
  assert.equal(berlinToday(new Date("2026-06-30T21:30:00Z")), "2026-06-30");
});

test("addDays läuft über Monats- und Sommerzeitgrenzen", () => {
  assert.equal(addDays("2026-03-01", -1), "2026-02-28");
  assert.equal(addDays("2026-03-28", 2), "2026-03-30");
  assert.equal(addDays("2026-10-26", -2), "2026-10-24");
});

test("isWeekday", () => {
  assert.equal(isWeekday("2026-11-30"), true); // Montag
  assert.equal(isWeekday("2026-11-27"), true); // Freitag
  assert.equal(isWeekday("2026-11-28"), false); // Samstag
  assert.equal(isWeekday("2026-11-29"), false); // Sonntag
  assert.equal(isWeekday("2026-02-31"), false); // kein echtes Datum
});

test("lastSchoolDay überspringt das Wochenende", () => {
  assert.equal(lastSchoolDay("2026-11-30"), "2026-11-27"); // Mo -> Fr
  assert.equal(lastSchoolDay("2026-12-01"), "2026-11-30"); // Di -> Mo
  assert.equal(lastSchoolDay("2026-11-28"), "2026-11-27"); // Sa -> Fr
  assert.equal(lastSchoolDay("2026-11-29"), "2026-11-27"); // So -> Fr
});

test("lastSchoolDayLabel ist dynamisch", () => {
  assert.equal(lastSchoolDayLabel("2026-11-30"), "Freitag"); // Montag
  assert.equal(lastSchoolDayLabel("2026-12-01"), "Gestern"); // Dienstag
  assert.equal(lastSchoolDayLabel("2026-11-28"), "Freitag"); // Samstag
  assert.equal(lastSchoolDayLabel("2026-11-29"), "Freitag"); // Sonntag
});

test("isValidReportDate", () => {
  const today = "2026-11-30"; // Montag
  assert.equal(isValidReportDate("2026-11-30", today), true);
  assert.equal(isValidReportDate("2026-11-27", today), true);
  assert.equal(isValidReportDate("2026-12-01", today), false); // Zukunft
  assert.equal(isValidReportDate("2026-11-28", today), false); // Samstag
  // Zurück bis zum 1. Januar 2026 (Donnerstag).
  assert.equal(isValidReportDate("2026-03-16", today), true);
  assert.equal(isValidReportDate("2026-01-01", today), true);
  assert.equal(isValidReportDate("2025-12-31", today), false);
  assert.equal(isValidReportDate("2025-09-01", today), false);
  assert.equal(isValidReportDate("30.11.2026", today), false);
  assert.equal(isValidReportDate("", today), false);
});

test("formatShort", () => {
  assert.equal(formatShort("2026-11-27"), "Fr., 27.11.");
  assert.equal(formatShort("2026-12-01"), "Di., 01.12.");
  assert.equal(formatWithYear("2025-09-01"), "Mo., 01.09.2025");
});

test("isValidReportDate: ab dem ersten Löschlauf zählt die Schuljahresgrenze", () => {
  // 2. August 2027 ist ein Montag, der 30. Juli 2027 ein Freitag.
  assert.equal(isValidReportDate("2027-08-02", "2027-08-02"), true);
  assert.equal(isValidReportDate("2027-07-30", "2027-08-02"), false);
  // Am 14. August (Samstag) sind Tage ab dem 1. August zulässig.
  assert.equal(isValidReportDate("2027-08-02", "2027-08-14"), true);
  assert.equal(isValidReportDate("2027-07-30", "2027-08-14"), false);
  // Am 30. Juli 2027 reicht der erste Zeitraum noch bis zum 1. Januar 2026.
  assert.equal(isValidReportDate("2026-01-02", "2027-07-30"), true);
  assert.equal(isValidReportDate("2025-12-31", "2027-07-30"), false);
});
