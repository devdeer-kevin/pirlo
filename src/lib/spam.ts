/**
 * Spam-Schutz ohne CAPTCHA und ohne Cookies: signierter Zeitstempel für die
 * Mindestausfüllzeit und gesalzener IP-Hash für das Rate-Limit.
 * Nur auf dem Server verwenden. Alle Funktionen sind rein: Secret, Zeit und
 * Datum kommen als Parameter, damit sie sich testen lassen.
 */
import { createHash, createHmac, timingSafeEqual } from "node:crypto";

/** Absendungen unter dieser Zeit gelten als automatisiert. */
export const MIN_FILL_MS = 3_000;
/** Ein Formular bleibt so lange gültig. Danach muss neu geladen werden. */
export const MAX_FORM_AGE_MS = 24 * 60 * 60 * 1000;

export const RATE_LIMIT_PER_HOUR = 5;
export const RATE_LIMIT_PER_DAY = 20;

function hmac(secret: string, purpose: string, value: string): string {
  return createHmac("sha256", secret).update(`${purpose}:${value}`).digest("hex");
}

/** Token für das Formular: Zeitstempel plus Signatur. */
export function signFormToken(secret: string, now: number): string {
  return `${now}.${hmac(secret, "form", String(now))}`;
}

export type TokenResult = "ok" | "too_fast" | "expired" | "invalid";

export function checkFormToken(
  secret: string,
  token: unknown,
  now: number,
): TokenResult {
  if (typeof token !== "string") return "invalid";
  const [issued, signature, ...rest] = token.split(".");
  if (!issued || !signature || rest.length > 0 || !/^\d{1,15}$/.test(issued)) {
    return "invalid";
  }
  const expected = Buffer.from(hmac(secret, "form", issued));
  const given = Buffer.from(signature);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) {
    return "invalid";
  }
  const age = now - Number(issued);
  if (age < MIN_FILL_MS) return "too_fast";
  if (age > MAX_FORM_AGE_MS) return "expired";
  return "ok";
}

/**
 * Gesalzener SHA-256-Hash der IP. Der Salt hängt am Secret und am Datum
 * (Europe/Berlin) und wechselt damit täglich. Ohne das Secret lässt sich
 * der Hash keiner IP zuordnen, über Tage hinweg auch nicht verketten.
 */
export function hashIp(secret: string, ip: string, berlinDate: string): string {
  const salt = hmac(secret, "rate-limit-salt", berlinDate);
  return createHash("sha256").update(`${salt}:${ip}`).digest("hex");
}

/** Beginn der laufenden Stunde, als Fenster für den Zähler. */
export function hourWindow(now: number): Date {
  return new Date(Math.floor(now / 3_600_000) * 3_600_000);
}
