# Meldeformular Schülerbeförderung (StER Magdeburg)

Anonymes Meldeformular des Stadtelternrats Magdeburg für Ausfälle und
Störungen bei Bus und Straßenbahn auf dem Schulweg (Hin- und Heimweg). Ziele, Grundsätze
und Phasen stehen in [CLAUDE.md](CLAUDE.md).

## Stand

Meldungen werden geprüft und in Postgres (Neon) gespeichert. Die Schulliste
(`src/data/schools.json`) enthält 72 Schulen: Grundschulen, weiterführende
Schulen und Förderschulen. Linien, Richtungen und Haltestellen der MVB
stehen in `src/data/transit.json` und stammen aus dem GTFS-Import.

## Entwicklung

Voraussetzung: Node.js 24.

```bash
npm install
npm run dev
```

| Befehl              | Zweck                                   |
| ------------------- | --------------------------------------- |
| `npm run dev`       | Entwicklungsserver auf Port 3000        |
| `npm run lint`      | ESLint                                  |
| `npm run typecheck` | TypeScript ohne Ausgabe                 |
| `npm test`          | Unit-Tests (Datumslogik, Node-Testrunner) |
| `npm run build`     | Produktions-Build                       |
| `npm run db:generate` | Migration aus `src/db/schema.ts` erzeugen |
| `npm run db:migrate`  | Migrationen auf die Datenbank anwenden   |
| `npm run hash-password -- name` | Eintrag für `VORSTAND_ACCOUNTS` erzeugen |
| `npm run import-gtfs` | Fahrplandaten neu erzeugen (siehe unten) |

Die CI (`.github/workflows/ci.yml`) führt dieselben Schritte aus.

## Aufbau

- `src/app/` Seiten: Formular, Impressum und Datenschutz (Platzhalter)
- `src/components/` Formular und Auswahl-Komponenten
- `src/lib/dates.ts` Datumslogik in `Europe/Berlin`
- `src/lib/schema.ts` zod-Schema, gemeinsam für Client und Server
- `src/lib/options.ts` feste Auswahllisten (gespeichert werden nur Schlüssel)
- `src/lib/data.ts` Zugriff auf Schulliste und Fahrplandaten
- `src/app/actions.ts` Server Actions: Formular-Token und Speichern
- `src/app/vorstand/` Login, Auswertung und CSV-Export
- `src/lib/stats.ts` Vorfälle bilden, zählen, CSV erzeugen
- `src/lib/session.ts` Konten und signierte Sitzung
- `src/db/` Drizzle-Schema und Verbindung, Migrationen in `drizzle/`
- `src/lib/spam.ts` signierter Zeitstempel und IP-Hash für das Rate-Limit
- `scripts/import-gtfs.mts` GTFS-Import für `src/data/transit.json`
- `src/fonts/` Outfit als WOFF2, selbst gehostet (SIL Open Font License)

## Datenbank und Umgebungsvariablen

Die Datenbank kommt über die Neon-Integration im Vercel Marketplace (Region
Frankfurt). Vercel setzt `DATABASE_URL` im Projekt selbst. Zusätzlich
braucht das Projekt zwei eigene Variablen, siehe `.env.example`:

- `APP_SECRET` signiert den Formular-Zeitstempel und salzt den IP-Hash
- `CRON_SECRET` schützt den täglichen Cron `/api/cron/cleanup`

Migrationen laufen automatisch bei jedem Production-Build auf Vercel
(`buildCommand` in `vercel.json`), vor `next build`. Schlägt eine Migration
fehl, bricht der Build ab und die bisherige Version bleibt online.
Preview-Builds migrieren nicht, weil sie dieselbe Datenbank nutzen.

Nach einer Änderung an `src/db/schema.ts`: `npm run db:generate`, die neue
Datei in `drizzle/` prüfen und committen. Der nächste Push auf `main`
wendet sie an.

Die Variablen der Datenbank sind in Vercel nur für Production und Preview
gesetzt. Lokal läuft das Formular deshalb ohne Datenbank: Alles bis zum
Speichern funktioniert, das Absenden endet mit einer Fehlermeldung. Für
lokale Tests `APP_SECRET` und `CRON_SECRET` in `.env.local` setzen.

Spam-Schutz: Honeypot-Feld, Mindestausfüllzeit von 3 Sekunden über einen
signierten Zeitstempel, höchstens 5 Meldungen pro Stunde und 20 pro Tag je
IP-Hash. Der Hash wechselt täglich, die Zähler löscht der Cron nach 24
Stunden. An der Meldung selbst hängen weder IP noch Zeitpunkt.

## Vorstandsbereich

Unter `/vorstand` liegt die Auswertung: Meldungen und Vorfälle nach
Zeitraum, Linie, Haltestelle, Schule, Problemart und Ticketart, der Filter
"Nur Beförderungspflicht" und zwei CSV-Exporte (alle Meldungen, aggregierte
Vorfälle). Ein Vorfall ist die Gruppe aller Meldungen mit gleicher Linie,
Richtung, Problem-Haltestelle, Datum und Soll-Abfahrt.

Konten stehen in der Umgebungsvariable `VORSTAND_ACCOUNTS` als
`name:bcrypt-hash`, mehrere mit Komma getrennt. Einen Eintrag erzeugen:

```bash
npm run hash-password -- benutzername
```

Das Skript fragt das Passwort verdeckt ab (mindestens 12 Zeichen) und gibt
den Eintrag aus. Den Wert in Vercel unter Environment Variables für
Production eintragen und neu deployen. Ein Konto entfernen heißt: Eintrag
aus der Variable löschen und neu deployen.

Die Sitzung ist ein signiertes HTTP-only-Cookie, gültig 8 Stunden und nur
für `/vorstand`. Anmeldeversuche sind auf 10 pro Stunde und 30 pro Tag je
IP-Hash begrenzt.

## Fahrplandaten aktualisieren

Zum Fahrplanwechsel der MVB, oder wenn sich Linien oder Haltestellen ändern:

```bash
npm run import-gtfs
```

Das Skript lädt den Feed "ÖPNV Deutschland" von gtfs.de (rund 335 MB),
filtert auf die Magdeburger Verkehrsbetriebe und schreibt
`src/data/transit.json` (Linien, Richtungen, Haltestellen) und
`src/data/departures.json` (Soll-Abfahrten). Danach die Änderungen an der Datei durchsehen
(`git diff`), das Formular kurz testen und die Datei committen.

- Voraussetzung ist das Programm `unzip`. Der Lauf dauert nach dem Download
  wenige Sekunden.
- Eine schon geladene Datei lässt sich mit
  `npm run import-gtfs -- --zip feed.zip --date JJJJ-MM-TT` verwenden.
- Nachtlinien (N1 bis N9) werden ausgelassen.
- Eine Richtung entsteht für jede Endhaltestelle, an der mindestens 5 % der
  Fahrten einer Linie enden. Fahrten zum Betriebshof fallen dadurch meist
  heraus. Die Haltestellenfolge ist der häufigste Fahrtverlauf der Richtung.
- Ausnahme Schulfahrten: Äste, die nur zu Schulbeginn und Schulschluss
  bedient werden, stehen in `SCHOOL_BRANCHES` im Skript (derzeit Bus 66 zur
  Reform, W.-Seelenbinder-Str.). Sie werden immer eine Richtung, und die
  Rückfahrten vom Ast ergänzen die Gegenrichtung. Fehlt ein Eintrag im
  neuen Feed, warnt das Skript. Nach dem Fahrplanwechsel die Liste prüfen.
- Soll-Abfahrten sind ein Regelfahrplan für Montag bis Freitag, 05:00 bis
  18:59 Uhr: Eine Abfahrt zählt, wenn sie an mindestens der Hälfte der
  Werktage im Feed vorkommt. Das Formular bietet sie als Vorschläge an (zur
  Schule die Abfahrten vor 11:00 Uhr, für den Heimweg die ab 11:00 Uhr), die
  freie Eingabe der Uhrzeit bleibt.
- Haltestellen werden über ihren Namen erkannt. Wird eine Haltestelle
  umbenannt, bekommt sie eine neue Kennung; ältere Meldungen behalten die
  alte.

Quelle und Lizenz: gtfs.de, Datengrundlage DELFI e.V., CC BY 4.0. Die
Quellenangabe steht im Footer der Seite.
