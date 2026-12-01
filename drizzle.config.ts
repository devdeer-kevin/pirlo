import { defineConfig } from "drizzle-kit";

// Migrationen laufen über die direkte Verbindung (ohne Pooler), die App
// selbst nutzt DATABASE_URL. Für `drizzle-kit generate` wird keine
// Verbindung gebraucht.
export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  dbCredentials: {
    url: process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL ?? "",
  },
});
