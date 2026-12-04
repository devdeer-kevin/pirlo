/**
 * GTFS-Import: Linien, Richtungen und Haltestellenfolgen der MVB.
 *
 * Quelle: gtfs.de, Feed "ÖPNV Deutschland" (Datengrundlage DELFI e.V.,
 * Lizenz CC BY 4.0). Das Skript lädt den Feed, filtert auf die MVB und
 * schreibt zwei Dateien, die ins Repo committet werden:
 *   src/data/transit.json     Linien, Richtungen, Haltestellenfolgen
 *   src/data/departures.json  Soll-Abfahrten am Vormittag (nur Server)
 * Die App liest zur Laufzeit nichts aus GTFS.
 *
 * Aufruf (zum Fahrplanwechsel, siehe README):
 *   npm run import-gtfs
 *   npm run import-gtfs -- --zip /pfad/zum/feed.zip --date 2026-11-28
 *
 * Voraussetzungen: Node 24 und das Kommandozeilenprogramm `unzip`.
 * stop_times.txt ist entpackt rund 2,5 GB groß und wird deshalb zeilenweise
 * aus dem Zip gelesen, nie als Ganzes geladen.
 */
import { spawn } from "node:child_process";
import { createWriteStream } from "node:fs";
import { mkdtemp, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { createInterface } from "node:readline";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";

const FEED_URL = "https://download.gtfs.de/germany/nv_free/latest.zip";
const AGENCY_NAME = "Magdeburger Verkehrsbetriebe AG";
const DATA_DIR = path.join(import.meta.dirname, "..", "src", "data");
const OUTPUT = path.join(DATA_DIR, "transit.json");
const DEPARTURES_OUTPUT = path.join(DATA_DIR, "departures.json");

/**
 * Soll-Abfahrten gibt es von 05:00 bis 18:59 Uhr, für den Weg zur Schule
 * und den Heimweg. Das Formular teilt die Liste um 11:00 Uhr nach dem Weg.
 * Der Feed reicht nur rund einen Monat in die Zukunft, gemeldet wird aber
 * auch für zurückliegende Tage. Statt eines Fahrplans je Datum entsteht
 * deshalb ein Regelfahrplan für Montag bis Freitag: Eine Abfahrt zählt,
 * wenn sie an mindestens der Hälfte der Werktage im Feed vorkommt. Feiertage
 * und einzelne Sonderfahrten fallen dadurch heraus.
 */
const DEPARTURE_FROM_MIN = 5 * 60;
const DEPARTURE_TO_MIN = 19 * 60;
const MIN_WEEKDAY_SHARE = 0.5;

/** Nachtlinien (N1 bis N9) fahren nicht zur Schulzeit. */
const NIGHT_LINE = /^N\d/;
/**
 * Eine Endhaltestelle wird zur Richtung, wenn mindestens dieser Anteil der
 * Fahrten einer Linie dort endet. Das blendet Ein- und Ausrückfahrten zum
 * Betriebshof und seltene Kurzläufer aus.
 */
const MIN_DIRECTION_SHARE = 0.05;
/**
 * Die Haltestellenfolge einer Richtung ist ihr häufigster Fahrtverlauf.
 * Ein abweichender Verlauf ergänzt sie nur, wenn er mindestens diesen
 * Anteil der Fahrten der Richtung ausmacht, dieselbe Reihenfolge hat und
 * höchstens MAX_EXTRA_STOPS zusätzliche Haltestellen bedient. Umleitungen
 * über andere Straßen und Ausrückfahrten vom Betriebshof bleiben außen vor,
 * weil sie die Reihenfolge durcheinanderbringen würden.
 */
const MIN_PATTERN_SHARE = 0.05;
const MAX_EXTRA_STOPS = 3;
/**
 * Schulfahrten: Äste, die nur zu Schulbeginn und Schulschluss bedient werden
 * und deshalb unter MIN_DIRECTION_SHARE bleiben. Eine allgemeine Regel gibt
 * es dafür nicht, weil sie auch die Ein- und Ausrückfahrten der
 * Straßenbahnen zu den Betriebshöfen aufnehmen würde. Für jeden Eintrag gilt:
 * - Die Fahrten zur Endhaltestelle `terminal` bilden immer eine Richtung.
 * - Fahrten, die dort beginnen, ergänzen die Haltestellenfolge ihrer
 *   Richtung um den Ast, auch wenn er mehr als MAX_EXTRA_STOPS Haltestellen
 *   hat. Der Ast steht am Anfang der Folge.
 * Fehlt ein Eintrag im Feed, warnt das Skript (Fahrplanwechsel prüfen).
 */
const SCHOOL_BRANCHES: { line: string; terminal: string; note: string }[] = [
  {
    line: "bus-66",
    terminal: "reform-werner-seelenbinder-str",
    note: "Mo bis Fr zu Schulbeginn und Schulschluss statt zum Bördepark",
  },
];

type Row = Record<string, string>;

function parseCsvLine(line: string): string[] {
  const out: string[] = [];
  let field = "";
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (quoted) {
      if (c === '"') {
        if (line[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          quoted = false;
        }
      } else {
        field += c;
      }
    } else if (c === '"') {
      quoted = true;
    } else if (c === ",") {
      out.push(field);
      field = "";
    } else {
      field += c;
    }
  }
  out.push(field);
  return out;
}

/**
 * Liest eine Datei zeilenweise aus dem Zip. `keep` bekommt die rohe Zeile
 * und entscheidet vor dem Parsen, ob sie gebraucht wird. Das spart bei
 * stop_times.txt den Großteil der Arbeit.
 */
async function* readCsv(
  zip: string,
  file: string,
  keep?: (rawLine: string) => boolean,
): AsyncGenerator<Row> {
  const child = spawn("unzip", ["-p", zip, file], {
    stdio: ["ignore", "pipe", "inherit"],
  });
  const failed = new Promise<never>((_, reject) => {
    child.on("error", (e) =>
      reject(new Error(`unzip ließ sich nicht starten: ${e.message}`)),
    );
  });
  failed.catch(() => {});
  const lines = createInterface({ input: child.stdout, crlfDelay: Infinity });
  let header: string[] | null = null;
  for await (const raw of lines) {
    if (!header) {
      header = parseCsvLine(raw.replace(/^﻿/, ""));
      continue;
    }
    if (raw === "" || (keep && !keep(raw))) continue;
    const values = parseCsvLine(raw);
    const row: Row = {};
    for (let i = 0; i < header.length; i++) row[header[i]] = values[i] ?? "";
    yield row;
  }
  await Promise.race([
    failed,
    new Promise<void>((resolve, reject) => {
      const done = (code: number | null) =>
        code === 0
          ? resolve()
          : reject(new Error(`unzip ${file} endete mit Code ${code}`));
      if (child.exitCode !== null) done(child.exitCode);
      else child.on("close", done);
    }),
  ]);
  if (!header) throw new Error(`${file} ist leer oder fehlt im Feed`);
}

function slug(text: string): string {
  return text
    .toLowerCase()
    .replace(/ä/g, "ae")
    .replace(/ö/g, "oe")
    .replace(/ü/g, "ue")
    .replace(/ß/g, "ss")
    .normalize("NFD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** "Magdeburg, Alter Markt" wird zu "Alter Markt". Andere Orte bleiben. */
function displayStopName(name: string): string {
  return name.replace(/^Magdeburg,\s*/, "").trim();
}

/**
 * Fügt die Haltestellen eines abweichenden Verlaufs in die Grundfolge ein:
 * jeweils hinter der letzten gemeinsamen Haltestelle davor.
 */
function isCompatible(base: string[], variant: string[]): boolean {
  let last = -1;
  let extras = 0;
  for (const stop of variant) {
    const index = base.indexOf(stop);
    if (index === -1) extras++;
    else if (index < last) return false;
    else last = index;
  }
  return extras > 0 && extras <= MAX_EXTRA_STOPS && base.includes(variant[0]);
}

/**
 * Ein Verlauf, der an einer Schulfahrt-Endhaltestelle beginnt: erst
 * Haltestellen, die die Grundfolge nicht kennt (der Ast), danach nur noch
 * Haltestellen der Grundfolge in derselben Reihenfolge.
 */
function isBranchStart(base: string[], variant: string[], terminal: string): boolean {
  if (variant[0] !== terminal || base.includes(terminal)) return false;
  const join = variant.findIndex((stop) => base.includes(stop));
  if (join === -1) return false;
  let last = -1;
  for (const stop of variant.slice(join)) {
    const index = base.indexOf(stop);
    if (index <= last) return false;
    last = index;
  }
  return true;
}

function mergePattern(base: string[], variant: string[]): string[] {
  const result = [...base];
  let insertAt = 0;
  for (const stop of variant) {
    const index = result.indexOf(stop);
    if (index !== -1) {
      insertAt = index + 1;
    } else {
      result.splice(insertAt, 0, stop);
      insertAt++;
    }
  }
  return result;
}

async function download(target: string): Promise<string> {
  console.log(`Lade ${FEED_URL} ...`);
  const response = await fetch(FEED_URL);
  if (!response.ok || !response.body) {
    throw new Error(`Download fehlgeschlagen: HTTP ${response.status}`);
  }
  await pipeline(
    Readable.fromWeb(response.body as Parameters<typeof Readable.fromWeb>[0]),
    createWriteStream(target),
  );
  const modified = response.headers.get("last-modified");
  return (modified ? new Date(modified) : new Date()).toISOString().slice(0, 10);
}

function parseArgs() {
  const args = process.argv.slice(2);
  const value = (flag: string) => {
    const i = args.indexOf(flag);
    return i === -1 ? undefined : args[i + 1];
  };
  return { zip: value("--zip"), date: value("--date") };
}

async function main() {
  const args = parseArgs();
  let zip = args.zip;
  let date = args.date;
  let tempDir: string | undefined;

  if (zip) {
    // Ohne --date gilt das Änderungsdatum der Datei als Stand des Feeds.
    date ??= (await stat(zip)).mtime.toISOString().slice(0, 10);
  } else {
    tempDir = await mkdtemp(path.join(tmpdir(), "gtfs-"));
    zip = path.join(tempDir, "feed.zip");
    date = await download(zip);
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date ?? "")) {
    throw new Error("--date muss die Form JJJJ-MM-TT haben");
  }

  try {
    // 1. Agency der MVB
    let agencyId: string | undefined;
    for await (const row of readCsv(zip, "agency.txt")) {
      if (row.agency_name === AGENCY_NAME) agencyId = row.agency_id;
    }
    if (!agencyId) throw new Error(`Agency "${AGENCY_NAME}" nicht gefunden`);

    // 2. Linien. Mehrere route_ids mit gleicher Nummer und gleichem
    //    Verkehrsmittel gehören zu einer Linie.
    type LineInfo = { id: string; name: string; type: "tram" | "bus" };
    const routeToLine = new Map<string, LineInfo>();
    const lineInfos = new Map<string, LineInfo>();
    for await (const row of readCsv(zip, "routes.txt")) {
      if (row.agency_id !== agencyId) continue;
      const name = row.route_short_name.trim();
      if (!name || NIGHT_LINE.test(name)) continue;
      const type =
        row.route_type === "0" ? "tram" : row.route_type === "3" ? "bus" : null;
      if (!type) {
        console.warn(`Linie ${name}: unbekannter route_type ${row.route_type}`);
        continue;
      }
      const id = `${type}-${slug(name)}`;
      const info = lineInfos.get(id) ?? { id, name, type };
      lineInfos.set(id, info);
      routeToLine.set(row.route_id, info);
    }
    console.log(`${lineInfos.size} Linien der MVB (ohne Nachtlinien)`);

    // 3. Fahrten dieser Linien
    const tripToLine = new Map<string, LineInfo>();
    const tripToService = new Map<string, string>();
    for await (const row of readCsv(zip, "trips.txt")) {
      const line = routeToLine.get(row.route_id);
      if (line) {
        tripToLine.set(row.trip_id, line);
        tripToService.set(row.trip_id, row.service_id);
      }
    }
    console.log(`${tripToLine.size} Fahrten`);

    // 4. Halte dieser Fahrten. trip_id steht in stop_times.txt vorn.
    console.log("Lese stop_times.txt, das dauert etwa eine Minute ...");
    type Call = { seq: number; stopId: string; headsign: string; time: string };
    const calls = new Map<string, Call[]>();
    const isOurTrip = (raw: string) =>
      tripToLine.has(raw.slice(0, raw.indexOf(",")));
    for await (const row of readCsv(zip, "stop_times.txt", isOurTrip)) {
      if (!tripToLine.has(row.trip_id)) continue;
      let list = calls.get(row.trip_id);
      if (!list) calls.set(row.trip_id, (list = []));
      list.push({
        seq: Number(row.stop_sequence),
        stopId: row.stop_id,
        headsign: row.stop_headsign.trim(),
        time: row.departure_time || row.arrival_time,
      });
    }

    // 5. Haltestellen. Steige mit parent_station werden zusammengefasst.
    const neededStops = new Set<string>();
    for (const list of calls.values()) {
      for (const call of list) neededStops.add(call.stopId);
    }
    const parentOf = new Map<string, string>();
    const rawNames = new Map<string, string>();
    for await (const row of readCsv(zip, "stops.txt")) {
      rawNames.set(row.stop_id, row.stop_name);
      if (neededStops.has(row.stop_id)) {
        parentOf.set(row.stop_id, row.parent_station || row.stop_id);
      }
    }
    // Die Kennung einer Haltestelle ist ihr Name als Slug. Die IDs im Feed
    // sind generiert und bleiben über Fahrplanstände nicht sicher gleich.
    const stopNames: Record<string, string> = {};
    const stationKey = new Map<string, string>();
    const keyOf = (stopId: string): string => {
      const station = parentOf.get(stopId);
      if (!station) throw new Error(`Haltestelle ${stopId} fehlt in stops.txt`);
      let key = stationKey.get(station);
      if (!key) {
        const name = displayStopName(rawNames.get(station) ?? "");
        if (!name) throw new Error(`Haltestelle ${station} hat keinen Namen`);
        key = slug(name);
        if (stopNames[key] && stopNames[key] !== name) {
          throw new Error(`Namenskonflikt: "${name}" und "${stopNames[key]}"`);
        }
        stopNames[key] = name;
        stationKey.set(station, key);
      }
      return key;
    };

    // 6. Fahrtverläufe je Linie und Endhaltestelle zählen
    type Pattern = { stops: string[]; count: number };
    type DirectionStats = {
      trips: number;
      patterns: Map<string, Pattern>;
      headsigns: Map<string, number>;
    };
    const stats = new Map<string, Map<string, DirectionStats>>();
    const tripsPerLine = new Map<string, number>();
    /** Je Fahrt: Richtung und Abfahrtsminuten an jeder Haltestelle. */
    const tripTimes = new Map<string, { dirId: string; stops: [string, number][] }>();
    for (const [tripId, list] of calls) {
      const line = tripToLine.get(tripId)!;
      list.sort((a, b) => a.seq - b.seq);
      const stops: string[] = [];
      const timed: [string, number][] = [];
      for (const call of list) {
        const key = keyOf(call.stopId);
        const [hh, mm] = call.time.split(":");
        timed.push([key, Number(hh) * 60 + Number(mm)]);
        // Zwei Steige derselben Haltestelle direkt hintereinander zählen einmal.
        if (stops[stops.length - 1] !== key) stops.push(key);
      }
      if (stops.length < 2) continue;
      const terminal = stops[stops.length - 1];
      tripTimes.set(tripId, { dirId: `${line.id}:${terminal}`, stops: timed });
      tripsPerLine.set(line.id, (tripsPerLine.get(line.id) ?? 0) + 1);
      let perLine = stats.get(line.id);
      if (!perLine) stats.set(line.id, (perLine = new Map()));
      let dir = perLine.get(terminal);
      if (!dir) {
        dir = { trips: 0, patterns: new Map(), headsigns: new Map() };
        perLine.set(terminal, dir);
      }
      dir.trips++;
      const patternKey = stops.join(">");
      const pattern = dir.patterns.get(patternKey) ?? { stops, count: 0 };
      pattern.count++;
      dir.patterns.set(patternKey, pattern);
      const headsign = list[0].headsign;
      if (headsign) {
        dir.headsigns.set(headsign, (dir.headsigns.get(headsign) ?? 0) + 1);
      }
    }

    // 7. Richtungen und Haltestellenfolgen ableiten
    const byCount = <T,>(entries: Iterable<[T, number]>) =>
      [...entries].sort((a, b) => b[1] - a[1] || String(a[0]).localeCompare(String(b[0])));
    const lines = [...lineInfos.values()]
      .filter((line) => stats.has(line.id))
      .sort(
        (a, b) =>
          (a.type === b.type ? 0 : a.type === "tram" ? -1 : 1) ||
          a.name.localeCompare(b.name, "de", { numeric: true }),
      )
      .map((line) => {
        const total = tripsPerLine.get(line.id)!;
        const branches = SCHOOL_BRANCHES.filter((b) => b.line === line.id).map(
          (b) => b.terminal,
        );
        const directions = [...stats.get(line.id)!]
          .filter(
            ([terminal, dir]) =>
              dir.trips / total >= MIN_DIRECTION_SHARE || branches.includes(terminal),
          )
          .sort((a, b) => b[1].trips - a[1].trips || a[0].localeCompare(b[0]))
          .map(([terminal, dir]) => {
            const patterns = [...dir.patterns.values()].sort(
              (a, b) => b.count - a.count || a.stops.join().localeCompare(b.stops.join()),
            );
            let stopIds = patterns[0].stops;
            for (const variant of patterns.slice(1)) {
              if (
                variant.count / dir.trips >= MIN_PATTERN_SHARE &&
                isCompatible(stopIds, variant.stops)
              ) {
                stopIds = mergePattern(stopIds, variant.stops);
              }
            }
            // Rückfahrten vom Schulfahrt-Ast, unabhängig von ihrem Anteil
            for (const variant of patterns) {
              if (branches.some((b) => isBranchStart(stopIds, variant.stops, b))) {
                stopIds = mergePattern(stopIds, variant.stops);
              }
            }
            const headsign = byCount(dir.headsigns)[0]?.[0] ?? stopNames[terminal];
            return { id: `${line.id}:${terminal}`, headsign, stopIds };
          });
        return { ...line, directions };
      });

    for (const branch of SCHOOL_BRANCHES) {
      const line = lines.find((l) => l.id === branch.line);
      if (!line?.directions.some((d) => d.id === `${branch.line}:${branch.terminal}`)) {
        console.warn(
          `Warnung: Schulfahrt ${branch.line} nach ${branch.terminal} fehlt im Feed ` +
            `(${branch.note}). SCHOOL_BRANCHES prüfen.`,
        );
      }
    }

    // Nur Haltestellen ausgeben, die in einer Richtung vorkommen.
    const usedStops = new Set(lines.flatMap((l) => l.directions.flatMap((d) => d.stopIds)));
    const stops = Object.fromEntries(
      [...usedStops].sort().map((key) => [key, stopNames[key]]),
    );

    const output = {
      version: `gtfs.de-nv-free-${date}`,
      source: {
        name: "gtfs.de, Datengrundlage DELFI e.V.",
        url: "https://gtfs.de/de/feeds/de_nv/",
        license: "CC BY 4.0",
      },
      stops,
      lines,
    };
    await writeFile(OUTPUT, JSON.stringify(output, null, 1) + "\n", "utf8");

    // 8. Soll-Abfahrten: Regelfahrplan Montag bis Freitag
    const neededServices = new Set(tripToService.values());
    const toUtc = (d: string) =>
      Date.UTC(Number(d.slice(0, 4)), Number(d.slice(4, 6)) - 1, Number(d.slice(6, 8)));
    const DAY = 24 * 60 * 60 * 1000;
    const WEEKDAYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
    /** Je Verkehrstage-Kennung: die Werktage (Mo bis Fr), an denen sie gilt. */
    const serviceDays = new Map<string, Set<number>>();
    const daysOf = (service: string) => {
      let set = serviceDays.get(service);
      if (!set) serviceDays.set(service, (set = new Set()));
      return set;
    };
    let firstDay = Infinity;
    let lastDay = -Infinity;
    for await (const row of readCsv(zip, "calendar.txt")) {
      if (!neededServices.has(row.service_id)) continue;
      const start = toUtc(row.start_date);
      const end = toUtc(row.end_date);
      firstDay = Math.min(firstDay, start);
      lastDay = Math.max(lastDay, end);
      for (let day = start; day <= end; day += DAY) {
        const weekday = new Date(day).getUTCDay();
        if (weekday >= 1 && weekday <= 5 && row[WEEKDAYS[weekday]] === "1") {
          daysOf(row.service_id).add(day);
        }
      }
    }
    for await (const row of readCsv(zip, "calendar_dates.txt")) {
      if (!neededServices.has(row.service_id)) continue;
      const day = toUtc(row.date);
      const weekday = new Date(day).getUTCDay();
      if (weekday < 1 || weekday > 5) continue;
      firstDay = Math.min(firstDay, day);
      lastDay = Math.max(lastDay, day);
      // 1 = fährt zusätzlich, 2 = fällt an diesem Tag aus
      if (row.exception_type === "1") daysOf(row.service_id).add(day);
      else daysOf(row.service_id).delete(day);
    }
    let weekdayCount = 0;
    for (let day = firstDay; day <= lastDay; day += DAY) {
      const weekday = new Date(day).getUTCDay();
      if (weekday >= 1 && weekday <= 5) weekdayCount++;
    }

    const directionStops = new Map<string, Set<string>>();
    for (const line of lines) {
      for (const direction of line.directions) {
        directionStops.set(direction.id, new Set(direction.stopIds));
      }
    }
    // Richtung > Haltestelle > Minute > Zahl der Werktage mit dieser Abfahrt
    const tally = new Map<string, Map<string, Map<number, number>>>();
    for (const [tripId, trip] of tripTimes) {
      const stopsOfDirection = directionStops.get(trip.dirId);
      const days = serviceDays.get(tripToService.get(tripId) ?? "")?.size ?? 0;
      if (!stopsOfDirection || days === 0) continue;
      let perDirection = tally.get(trip.dirId);
      if (!perDirection) tally.set(trip.dirId, (perDirection = new Map()));
      // Die Endhaltestelle hat keine Abfahrt mehr.
      for (const [stop, minute] of trip.stops.slice(0, -1)) {
        if (!stopsOfDirection.has(stop)) continue;
        if (minute < DEPARTURE_FROM_MIN || minute >= DEPARTURE_TO_MIN) continue;
        let perStop = perDirection.get(stop);
        if (!perStop) perDirection.set(stop, (perStop = new Map()));
        perStop.set(minute, (perStop.get(minute) ?? 0) + days);
      }
    }
    const departures: Record<string, Record<string, number[]>> = {};
    let departureCount = 0;
    for (const dirId of [...tally.keys()].sort()) {
      const perDirection = tally.get(dirId)!;
      const out: Record<string, number[]> = {};
      for (const stop of [...perDirection.keys()].sort()) {
        const minutes = [...perDirection.get(stop)!]
          .filter(([, days]) => days / weekdayCount >= MIN_WEEKDAY_SHARE)
          .map(([minute]) => minute)
          .sort((a, b) => a - b);
        if (minutes.length > 0) {
          out[stop] = minutes;
          departureCount += minutes.length;
        }
      }
      departures[dirId] = out;
    }
    const isoDay = (ms: number) => new Date(ms).toISOString().slice(0, 10);
    await writeFile(
      DEPARTURES_OUTPUT,
      JSON.stringify({
        version: output.version,
        // Minuten seit Mitternacht, Regelfahrplan Montag bis Freitag
        fromMinute: DEPARTURE_FROM_MIN,
        toMinute: DEPARTURE_TO_MIN,
        basis: { from: isoDay(firstDay), to: isoDay(lastDay), weekdays: weekdayCount },
        directions: departures,
      }) + "\n",
      "utf8",
    );
    console.log(
      `Geschrieben: ${path.relative(process.cwd(), DEPARTURES_OUTPUT)} (${departureCount} Abfahrten, ` +
        `Grundlage ${weekdayCount} Werktage vom ${isoDay(firstDay)} bis ${isoDay(lastDay)})`,
    );

    console.log(`\nGeschrieben: ${path.relative(process.cwd(), OUTPUT)}`);
    console.log(`Stand ${output.version}, ${lines.length} Linien, ${usedStops.size} Haltestellen`);
    for (const line of lines) {
      const dirs = line.directions
        .map((d) => `${d.headsign} (${d.stopIds.length})`)
        .join(" | ");
      console.log(`  ${line.type === "tram" ? "Tram" : "Bus "} ${line.name.padEnd(3)} ${dirs}`);
    }
  } finally {
    if (tempDir) await rm(tempDir, { recursive: true, force: true });
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
