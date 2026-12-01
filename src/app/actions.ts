"use server";

import { eq, sql, sum } from "drizzle-orm";
import { headers } from "next/headers";
import { getDb } from "@/db";
import { rateLimits, reports } from "@/db/schema";
import { gtfsVersion } from "@/lib/data";
import { berlinToday } from "@/lib/dates";
import { createReportSchema } from "@/lib/schema";
import {
  RATE_LIMIT_PER_DAY,
  RATE_LIMIT_PER_HOUR,
  checkFormToken,
  hashIp,
  hourWindow,
  signFormToken,
} from "@/lib/spam";

export type SubmitResult =
  | { ok: true }
  | { ok: false; error: "invalid" | "expired" | "rate_limited" | "server" };

function appSecret(): string {
  const secret = process.env.APP_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("APP_SECRET fehlt oder ist kürzer als 32 Zeichen");
  }
  return secret;
}

/** Signierter Zeitstempel, den das Formular beim Laden abholt. */
export async function getFormToken(): Promise<string> {
  return signFormToken(appSecret(), Date.now());
}

async function clientIp(): Promise<string> {
  const h = await headers();
  // Vercel setzt x-forwarded-for; der erste Eintrag ist der Client.
  const forwarded = h.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || h.get("x-real-ip") || "unknown";
}

/**
 * Erhöht den Zähler der laufenden Stunde und prüft beide Grenzen.
 * Die IP selbst wird nirgends gespeichert oder protokolliert.
 */
async function withinRateLimit(now: number): Promise<boolean> {
  const db = getDb();
  const ipHash = hashIp(appSecret(), await clientIp(), berlinToday(new Date(now)));
  const [row] = await db
    .insert(rateLimits)
    .values({ ipHash, windowStart: hourWindow(now), count: 1 })
    .onConflictDoUpdate({
      target: [rateLimits.ipHash, rateLimits.windowStart],
      set: { count: sql`${rateLimits.count} + 1` },
    })
    .returning({ count: rateLimits.count });
  if (row.count > RATE_LIMIT_PER_HOUR) return false;

  // Der Hash wechselt täglich, alle Zeilen dazu gehören also zu heute.
  const [day] = await db
    .select({ total: sum(rateLimits.count) })
    .from(rateLimits)
    .where(eq(rateLimits.ipHash, ipHash));
  return Number(day.total ?? 0) <= RATE_LIMIT_PER_DAY;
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

    if (!(await withinRateLimit(now))) return { ok: false, error: "rate_limited" };

    const { privacyAccepted: _consent, ...values } = parsed.data;
    void _consent;
    await getDb().insert(reports).values({ ...values, gtfsVersion });
    return { ok: true };
  } catch (error) {
    // Nur die Fehlermeldung, nie die Eingabe oder die IP protokollieren.
    console.error("submitReport:", error instanceof Error ? error.message : "Fehler");
    return { ok: false, error: "server" };
  }
}
