import { lt } from "drizzle-orm";
import { getDb } from "@/db";
import { rateLimits } from "@/db/schema";

/**
 * Täglicher Cron (siehe vercel.json): löscht Rate-Limit-Zähler, die älter
 * als 24 Stunden sind. Vercel schickt CRON_SECRET als Bearer-Token mit,
 * andere Aufrufe werden abgelehnt.
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response("Unauthorized", { status: 401 });
  }
  const cutoff = new Date(Date.now() - 24 * 60 * 60 * 1000);
  await getDb().delete(rateLimits).where(lt(rateLimits.windowStart, cutoff));
  return Response.json({ ok: true });
}
