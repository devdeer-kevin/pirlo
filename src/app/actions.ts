"use server";

import departuresJson from "@/data/departures.json";
import { getDb } from "@/db";
import { reports } from "@/db/schema";
import { gtfsVersion } from "@/lib/data";
import { berlinToday } from "@/lib/dates";
import { createReportSchema } from "@/lib/schema";
import {
  RATE_LIMIT_PER_DAY,
  RATE_LIMIT_PER_HOUR,
  checkFormToken,
  signFormToken,
} from "@/lib/spam";
import { appSecret, withinRateLimit } from "@/lib/server";

export type SubmitResult =
  | { ok: true }
  | { ok: false; error: "invalid" | "expired" | "rate_limited" | "server" };

/** Signierter Zeitstempel, den das Formular beim Laden abholt. */
export async function getFormToken(): Promise<string> {
  return signFormToken(appSecret(), Date.now());
}

const departures = departuresJson as {
  directions: Record<string, Record<string, number[]>>;
};

/**
 * Soll-Abfahrten (05:00 bis 18:59 Uhr) für eine Haltestelle in einer
 * Richtung, als "HH:MM". Grundlage ist der Regelfahrplan Montag bis Freitag aus dem
 * GTFS-Import. Die Daten bleiben auf dem Server, damit das Formular klein
 * bleibt. Unbekannte Kennungen ergeben eine leere Liste.
 */
export async function getDepartures(
  directionId: unknown,
  stopId: unknown,
): Promise<string[]> {
  if (typeof directionId !== "string" || typeof stopId !== "string") return [];
  const direction = Object.hasOwn(departures.directions, directionId)
    ? departures.directions[directionId]
    : undefined;
  const minutes = direction && Object.hasOwn(direction, stopId) ? direction[stopId] : [];
  return minutes.map(
    (m) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`,
  );
}

/**
 * Nimmt eine Meldung entgegen. `input` kommt ungeprüft vom Client, der
 * Server prüft alles noch einmal mit demselben Schema.
 */
export async function submitReport(input: unknown): Promise<SubmitResult> {
  try {
    const raw = (typeof input === "object" && input !== null ? input : {}) as {
      report?: unknown;
      token?: unknown;
      website?: unknown;
    };
    const now = Date.now();

    // Honeypot gefüllt oder zu schnell abgeschickt: Erfolg melden, nichts
    // speichern. So lernt ein Bot nicht, woran er gescheitert ist.
    if (typeof raw.website === "string" && raw.website !== "") return { ok: true };
    const token = checkFormToken(appSecret(), raw.token, now);
    if (token === "too_fast") return { ok: true };
    if (token !== "ok") return { ok: false, error: "expired" };

    const parsed = createReportSchema(berlinToday(new Date(now))).safeParse(raw.report);
    if (!parsed.success) return { ok: false, error: "invalid" };

    const allowed = await withinRateLimit("report", now, {
      perHour: RATE_LIMIT_PER_HOUR,
      perDay: RATE_LIMIT_PER_DAY,
    });
    if (!allowed) return { ok: false, error: "rate_limited" };

    // Die Kenntnisnahme der Datenschutzerklärung wird geprüft, aber nicht
    // gespeichert.
    const { privacyAcknowledged: _acknowledged, ...values } = parsed.data;
    void _acknowledged;
    await getDb().insert(reports).values({ ...values, gtfsVersion });
    return { ok: true };
  } catch (error) {
    // Nur die Fehlermeldung, nie die Eingabe oder die IP protokollieren.
    console.error("submitReport:", error instanceof Error ? error.message : "Fehler");
    return { ok: false, error: "server" };
  }
}
