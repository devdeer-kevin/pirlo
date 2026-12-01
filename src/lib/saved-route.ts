/**
 * "Meine Strecke merken": Opt-in, nur im localStorage dieses Geräts.
 * Jeder Zugriff steht in try/catch, weil localStorage fehlen oder gesperrt
 * sein kann (privater Modus, blockierte Website-Daten).
 */
import { z } from "zod";
import { getDirection, getSchool } from "./data";
import { SCHOOL_LEVELS, TICKET_TYPES, valuesOf } from "./options";

const STORAGE_KEY = "ster-meldung-strecke";

const savedRouteSchema = z.object({
  schoolId: z.string(),
  schoolLevel: z.enum(valuesOf(SCHOOL_LEVELS)),
  ticketType: z.enum(valuesOf(TICKET_TYPES)),
  lineId: z.string(),
  directionId: z.string(),
  fromStopId: z.string(),
  toStopId: z.string(),
});

export type SavedRoute = z.infer<typeof savedRouteSchema>;

/** Prüft die gespeicherte Strecke gegen die aktuellen Listen. */
function isStillValid(route: SavedRoute): boolean {
  const school = getSchool(route.schoolId);
  if (!school) return false;
  if (school.level !== "both" && school.level !== route.schoolLevel) {
    return false;
  }
  const direction = getDirection(route.lineId, route.directionId);
  if (!direction) return false;
  const from = direction.stopIds.indexOf(route.fromStopId);
  const to = direction.stopIds.indexOf(route.toStopId);
  return from !== -1 && to > from;
}

export function loadSavedRoute(): SavedRoute | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = savedRouteSchema.safeParse(JSON.parse(raw));
    if (!parsed.success || !isStillValid(parsed.data)) return null;
    return parsed.data;
  } catch {
    return null;
  }
}

export function saveRoute(route: SavedRoute): boolean {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(route));
    return true;
  } catch {
    return false;
  }
}

export function clearSavedRoute(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Nichts zu tun: ohne Zugriff ist auch nichts gespeichert.
  }
}
