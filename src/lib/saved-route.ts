/**
 * "Meine Strecke merken": Opt-in, nur im localStorage dieses Geräts, je Weg
 * (zur Schule, nach Hause) ein eigener Eintrag. Jeder Zugriff steht in
 * try/catch, weil localStorage fehlen oder gesperrt sein kann (privater
 * Modus, blockierte Website-Daten).
 */
import { z } from "zod";
import { getDirection, getSchool } from "./data";
import {
  SCHOOL_LEVELS,
  TICKET_TYPES,
  TRIP_TYPES,
  valuesOf,
  type TripType,
} from "./options";

const STORAGE_KEYS: Record<TripType, string> = {
  to_school: "ster-meldung-strecke-to_school",
  from_school: "ster-meldung-strecke-from_school",
};
/** Schlüssel aus der Zeit vor der Trennung nach Weg. Wird nur noch gelöscht. */
const LEGACY_KEY = "ster-meldung-strecke";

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
export type SavedRoutes = Record<TripType, SavedRoute | null>;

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

function load(trip: TripType): SavedRoute | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS[trip]);
    if (!raw) return null;
    const parsed = savedRouteSchema.safeParse(JSON.parse(raw));
    if (!parsed.success || !isStillValid(parsed.data)) return null;
    return parsed.data;
  } catch {
    return null;
  }
}

/** Die gespeicherten Strecken beider Wege. */
export function loadSavedRoutes(): SavedRoutes {
  return Object.fromEntries(
    valuesOf(TRIP_TYPES).map((trip) => [trip, load(trip)]),
  ) as SavedRoutes;
}

export function saveRoute(trip: TripType, route: SavedRoute): boolean {
  try {
    window.localStorage.setItem(STORAGE_KEYS[trip], JSON.stringify(route));
    return true;
  } catch {
    return false;
  }
}

/** Entfernt die Strecke eines Wegs. */
export function clearSavedRoute(trip: TripType): void {
  try {
    window.localStorage.removeItem(STORAGE_KEYS[trip]);
  } catch {
    // Nichts zu tun: ohne Zugriff ist auch nichts gespeichert.
  }
}

/** "Gespeicherte Strecke löschen": entfernt die Einträge beider Wege. */
export function clearAllSavedRoutes(): void {
  try {
    for (const key of Object.values(STORAGE_KEYS)) {
      window.localStorage.removeItem(key);
    }
    window.localStorage.removeItem(LEGACY_KEY);
  } catch {
    // Nichts zu tun: ohne Zugriff ist auch nichts gespeichert.
  }
}
