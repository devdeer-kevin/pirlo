import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "./schema";

let cached: ReturnType<typeof create> | undefined;

function create(url: string) {
  return drizzle(neon(url), { schema });
}

/**
 * Datenbankverbindung (Neon über HTTP). Erst beim ersten Zugriff angelegt,
 * damit der Build ohne DATABASE_URL läuft.
 */
export function getDb() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL ist nicht gesetzt");
  return (cached ??= create(url));
}
