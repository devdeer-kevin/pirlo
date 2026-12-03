import { lt, lte } from "drizzle-orm";
import { getDb } from "@/db";
import { rateLimits, reports } from "@/db/schema";
import { berlinToday } from "@/lib/dates";
import { reportRetention } from "@/lib/retention";

/**
 * Täglicher Cron (siehe vercel.json). Vercel schickt CRON_SECRET als
 * Bearer-Token mit, andere Aufrufe werden abgelehnt.
 *
 * 1. Löscht Rate-Limit-Zähler, die älter als 24 Stunden sind.
 * 2. Löscht Meldungen aus abgelaufenen Schuljahren: ab dem 1. August alles
 *    mit einem Datum bis zum 31. Juli desselben Jahres (Europe/Berlin).
 *    An den übrigen Tagen trifft das nur noch Meldungen, die nachträglich
 *    für ein abgelaufenes Schuljahr abgegeben wurden. Der erste Zeitraum
 *    (1. Januar 2026 bis 31. Juli 2027) wird erst am 1. August 2027
 *    gelöscht, vorher löscht der Cron keine Meldung.
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response("Unauthorized", { status: 401 });
  }
  const db = getDb();

  const cutoff = new Date(Date.now() - 24 * 60 * 60 * 1000);
  await db.delete(rateLimits).where(lt(rateLimits.windowStart, cutoff));

  const { deleteThrough } = reportRetention(berlinToday());
  await db.delete(reports).where(lte(reports.reportDate, deleteThrough));

  return Response.json({ ok: true });
}
