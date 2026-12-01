/**
 * Gemeinsame Server-Helfer: Secret, Client-IP und Zähler für Rate-Limits.
 * Nur aus Server Actions, Route Handlern und Server Components verwenden.
 */
import { eq, sql, sum } from "drizzle-orm";
import { headers } from "next/headers";
import { getDb } from "@/db";
import { rateLimits } from "@/db/schema";
import { berlinToday } from "@/lib/dates";
import { hashIp, hourWindow } from "@/lib/spam";

export function appSecret(): string {
  const secret = process.env.APP_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("APP_SECRET fehlt oder ist kürzer als 32 Zeichen");
  }
  return secret;
}

async function clientIp(): Promise<string> {
  const h = await headers();
  // Vercel setzt x-forwarded-for; der erste Eintrag ist der Client.
  const forwarded = h.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || h.get("x-real-ip") || "unknown";
}

/**
 * Erhöht den Zähler der laufenden Stunde und prüft die Grenzen. `scope`
 * trennt die Zähler für Meldungen und Anmeldeversuche. Die IP selbst wird
 * nirgends gespeichert oder protokolliert, nur ihr täglich wechselnder Hash.
 */
export async function withinRateLimit(
  scope: string,
  now: number,
  limits: { perHour: number; perDay: number },
): Promise<boolean> {
  const db = getDb();
  const ipHash = hashIp(
    appSecret(),
    `${scope}:${await clientIp()}`,
    berlinToday(new Date(now)),
  );
  const [row] = await db
    .insert(rateLimits)
    .values({ ipHash, windowStart: hourWindow(now), count: 1 })
    .onConflictDoUpdate({
      target: [rateLimits.ipHash, rateLimits.windowStart],
      set: { count: sql`${rateLimits.count} + 1` },
    })
    .returning({ count: rateLimits.count });
  if (row.count > limits.perHour) return false;

  // Der Hash wechselt täglich, alle Zeilen dazu gehören also zu heute.
  const [day] = await db
    .select({ total: sum(rateLimits.count) })
    .from(rateLimits)
    .where(eq(rateLimits.ipHash, ipHash));
  return Number(day.total ?? 0) <= limits.perDay;
}
