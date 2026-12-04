"use client";

import { Analytics } from "@vercel/analytics/next";

/**
 * Vercel Web Analytics für die öffentlichen Seiten. Ohne Cookies, das Skript
 * kommt von der eigenen Domain (/_vercel/insights). Eingebunden nur im
 * Layout des Formulars, der Vorstandsbereich wird nicht gezählt.
 *
 * Übertragen wird nur die Adresse ohne Suchparameter und Anker, damit nie
 * etwas aus der URL in der Statistik landet. Steht so in der
 * Datenschutzerklärung (Abschnitt 9).
 */
export function WebAnalytics() {
  return (
    <Analytics
      beforeSend={(event) => {
        const url = new URL(event.url);
        if (url.pathname.startsWith("/vorstand")) return null;
        url.search = "";
        url.hash = "";
        return { ...event, url: url.toString() };
      }}
    />
  );
}
