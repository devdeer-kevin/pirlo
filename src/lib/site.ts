/** Die Adresse, unter der das Formular öffentlich laufen soll. */
export const PUBLIC_HOST = "meldung.stadtelternrat-magdeburg.de";

/**
 * Basis für Canonical, Vorschaubild, robots.txt und Sitemap.
 *
 * Auf Vercel ist das die Produktionsadresse des Projekts: zuerst
 * pirlo-blond.vercel.app, nach dem Verbinden der Domain automatisch
 * PUBLIC_HOST (ab dem nächsten Deployment). So zeigt das Vorschaubild nie
 * auf eine Adresse, die es noch nicht gibt.
 */
export const SITE_URL = `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL ?? PUBLIC_HOST}`;
