/**
 * Anmeldung für den Vorstandsbereich: Konten aus einer Umgebungsvariable,
 * Sitzung als signierter Wert für ein HTTP-only-Cookie. Nur auf dem Server
 * verwenden. Die Funktionen sind rein, Secret und Zeit kommen als Parameter.
 */
import { createHmac, timingSafeEqual } from "node:crypto";

export const SESSION_COOKIE = "vorstand_session";
export const SESSION_MAX_AGE_S = 8 * 60 * 60;

const USERNAME = /^[a-z0-9._-]{1,40}$/;

/**
 * VORSTAND_ACCOUNTS hat die Form "name:bcrypt-hash,name2:bcrypt-hash".
 * Ungültige Einträge werden übersprungen.
 */
export function parseAccounts(raw: string | undefined): Map<string, string> {
  const accounts = new Map<string, string>();
  for (const entry of (raw ?? "").split(",")) {
    const separator = entry.indexOf(":");
    if (separator === -1) continue;
    const name = entry.slice(0, separator).trim().toLowerCase();
    const hash = entry.slice(separator + 1).trim();
    if (USERNAME.test(name) && /^\$2[aby]\$\d{2}\$.{53}$/.test(hash)) {
      accounts.set(name, hash);
    }
  }
  return accounts;
}

function sign(secret: string, payload: string): string {
  return createHmac("sha256", secret).update(`session:${payload}`).digest("hex");
}

export function createSession(secret: string, user: string, now: number): string {
  const payload = `${user}.${now + SESSION_MAX_AGE_S * 1000}`;
  return `${payload}.${sign(secret, payload)}`;
}

/** Gibt den Benutzernamen zurück, wenn Signatur und Ablauf stimmen. */
export function readSession(
  secret: string,
  value: string | undefined,
  now: number,
): string | null {
  if (!value) return null;
  const last = value.lastIndexOf(".");
  const middle = value.lastIndexOf(".", last - 1);
  if (last === -1 || middle === -1) return null;
  const user = value.slice(0, middle);
  const expires = value.slice(middle + 1, last);
  const signature = value.slice(last + 1);
  if (!USERNAME.test(user) || !/^\d{1,15}$/.test(expires)) return null;
  const expected = Buffer.from(sign(secret, `${user}.${expires}`));
  const given = Buffer.from(signature);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) {
    return null;
  }
  return Number(expires) > now ? user : null;
}
