import {
  date,
  integer,
  pgTable,
  primaryKey,
  text,
  time,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

/**
 * Meldungen. Gespeichert werden nur die Formularwerte, alle als Schlüssel
 * aus festen Listen. Bewusst ohne created_at, IP-Adresse oder User-Agent.
 */
export const reports = pgTable("reports", {
  id: uuid("id").primaryKey().defaultRandom(),
  reportDate: date("report_date").notNull(),
  /** Weg: 'to_school' oder 'from_school'. */
  tripType: text("trip_type").notNull(),
  schoolId: text("school_id").notNull(),
  schoolLevel: text("school_level").notNull(),
  ticketType: text("ticket_type").notNull(),
  childrenCount: text("children_count").notNull(),
  lineId: text("line_id").notNull(),
  directionId: text("direction_id").notNull(),
  fromStopId: text("from_stop_id").notNull(),
  toStopId: text("to_stop_id").notNull(),
  incidentStopId: text("incident_stop_id").notNull(),
  scheduledTime: time("scheduled_time").notNull(),
  problemType: text("problem_type").notNull(),
  vehicleDelay: text("vehicle_delay"),
  arrivalDelay: text("arrival_delay").notNull(),
  infoSource: text("info_source"),
  /** Version des Fahrplandatensatzes beim Absenden. */
  gtfsVersion: text("gtfs_version").notNull(),
});

/**
 * Zähler für das Rate-Limit, je IP-Hash und Stunde. Ohne Bezug zu den
 * Meldungen. Der Hash wechselt täglich, die Zeilen werden nach 24 Stunden
 * gelöscht (Cron).
 */
export const rateLimits = pgTable(
  "rate_limits",
  {
    ipHash: text("ip_hash").notNull(),
    windowStart: timestamp("window_start", { withTimezone: true }).notNull(),
    count: integer("count").notNull().default(0),
  },
  (table) => [primaryKey({ columns: [table.ipHash, table.windowStart] })],
);
