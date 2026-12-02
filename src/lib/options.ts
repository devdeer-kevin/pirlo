/**
 * Feste Auswahllisten des Formulars. Gespeichert werden nur die Schlüssel
 * (`value`), die Beschriftungen sind reine Anzeige.
 */

export type Option<V extends string = string> = {
  readonly value: V;
  readonly label: string;
  readonly hint?: string;
};

/** Richtung des Schulwegs. */
export const TRIP_TYPES = [
  { value: "to_school", label: "Zur Schule" },
  { value: "from_school", label: "Nach Hause bzw. zum Hort" },
] as const satisfies readonly Option[];

export type TripType = (typeof TRIP_TYPES)[number]["value"];

export const SCHOOL_LEVELS = [
  { value: "primary", label: "Grundschule" },
  { value: "secondary", label: "Weiterführende Schule" },
] as const satisfies readonly Option[];

export const TICKET_TYPES = [
  {
    value: "free",
    label: "Kostenfreies Schülerticket",
    hint: "Anspruch auf Schülerbeförderung",
  },
  { value: "nine_euro", label: "9-Euro-Variante" },
] as const satisfies readonly Option[];

export const CHILDREN_COUNTS = [
  { value: "1", label: "1" },
  { value: "2", label: "2" },
  { value: "3plus", label: "3 oder mehr" },
] as const satisfies readonly Option[];

export const PROBLEM_TYPES = [
  { value: "cancelled", label: "Fahrt fiel aus" },
  { value: "delayed", label: "Fahrzeug verspätet" },
  { value: "ended_early", label: "Fahrt endete vorzeitig" },
  { value: "too_full", label: "Zu voll, Kind wurde nicht mitgenommen" },
  { value: "early", label: "Zu früh abgefahren" },
  { value: "missed_connection", label: "Anschluss verpasst" },
  { value: "no_replacement", label: "Ersatzverkehr fehlte" },
  { value: "other", label: "Sonstiges" },
] as const satisfies readonly Option[];

export const VEHICLE_DELAYS = [
  { value: "under_5", label: "unter 5 Min" },
  { value: "5_to_15", label: "5 bis 15 Min" },
  { value: "15_to_30", label: "15 bis 30 Min" },
  { value: "over_30", label: "über 30 Min" },
] as const satisfies readonly Option[];

/** Folge der Störung: wie viel später am Ziel angekommen, egal welcher Weg. */
export const ARRIVAL_DELAYS = [
  { value: "on_time", label: "Pünktlich" },
  { value: "up_to_15", label: "bis 15 Min" },
  { value: "15_to_30", label: "15 bis 30 Min" },
  { value: "over_30", label: "über 30 Min" },
  { value: "not_arrived", label: "Gar nicht angekommen" },
] as const satisfies readonly Option[];

export const INFO_SOURCES = [
  { value: "stop_display", label: "Anzeige an der Haltestelle" },
  { value: "app", label: "App" },
  { value: "announcement", label: "Durchsage" },
  { value: "none", label: "Keine Information" },
] as const satisfies readonly Option[];

/** Schlüssel einer Liste als Tupel für z.enum. */
export function valuesOf<const T extends readonly Option[]>(
  options: T,
): { [K in keyof T]: T[K]["value"] } {
  return options.map((o) => o.value) as { [K in keyof T]: T[K]["value"] };
}
