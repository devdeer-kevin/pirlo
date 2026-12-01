/**
 * Zugriff auf Schulliste und Fahrplandaten.
 *
 * Schulen: `src/data/schools.json`. Weiterführende Schulen und
 * Förderschulen aus der Übersicht "Weiterführende Schulen in Magdeburg" des
 * Stadtelternrats (Stand Oktober 2026, Grundlage Schulkompass 2026),
 * Grundschulen aus der Adressliste auf magdeburg.de (abgerufen am
 * 01.12.2026, 37 Einträge).
 * Fahrplan: `src/data/transit.json`, erzeugt von `scripts/import-gtfs.mts`
 * aus dem GTFS-Feed von gtfs.de (Datengrundlage DELFI e.V., CC BY 4.0).
 * Die Datei nicht von Hand ändern.
 */
import schoolsJson from "@/data/schools.json";
import transitJson from "@/data/transit.json";

export type SchoolLevel = "primary" | "secondary";

export type School = {
  id: string;
  name: string;
  level: SchoolLevel | "both";
};

export type Direction = {
  id: string;
  /** Endhaltestelle, dient als Beschriftung der Richtung. */
  headsign: string;
  stopIds: string[];
};

export type Line = {
  id: string;
  name: string;
  type: "tram" | "bus";
  directions: Direction[];
};

type Transit = {
  version: string;
  source: { name: string; url: string; license: string };
  stops: Record<string, string>;
  lines: Line[];
};

export const schools = schoolsJson as School[];
const transit = transitJson as Transit;

export const lines = transit.lines;
export const gtfsVersion = transit.version;
export const transitSource = transit.source;
/** Kennungen aller Haltestellen im Fahrplandatensatz. */
export const transitStopIds = Object.keys(transit.stops);

export function getSchool(id: string | null): School | undefined {
  return schools.find((s) => s.id === id);
}

export function getLine(id: string | null): Line | undefined {
  return lines.find((l) => l.id === id);
}

export function getDirection(
  lineId: string | null,
  directionId: string | null,
): Direction | undefined {
  return getLine(lineId)?.directions.find((d) => d.id === directionId);
}

export function stopName(id: string): string {
  return transit.stops[id] ?? id;
}

export function lineLabel(line: Line): string {
  return `${line.type === "tram" ? "Straßenbahn" : "Bus"} ${line.name}`;
}
