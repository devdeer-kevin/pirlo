# Meldeformular Schülerbeförderung (StER Magdeburg)

Anonymes Meldeformular des Stadtelternrats Magdeburg (StER). Eltern melden, wenn ihr Kind wegen eines Ausfalls oder einer Störung bei Bus oder Straßenbahn der MVB nicht pünktlich zur Schule gekommen ist. Die Meldungen werden ausgewertet und gesammelt an die MVB bzw. die Stadt übergeben.

Rechtlicher Hintergrund: Nach § 71 SchulG LSA ist die Landeshauptstadt Magdeburg Träger der Schülerbeförderung und muss anspruchsberechtigte Schülerinnen und Schüler unter zumutbaren Bedingungen zur Schule befördern. Wer anspruchsberechtigt ist, regelt die Satzung über die Schülerbeförderung der Landeshauptstadt Magdeburg. Seit dem Schuljahr 2023/24 gibt es das "Schülerticket Magdeburg" für alle Schülerinnen und Schüler mit Wohnsitz und Schule in Magdeburg: kostenfrei für Anspruchsberechtigte, als 9-Euro-Variante für alle anderen. Die Beförderungspflicht der Stadt gilt nur für die Kinder mit kostenfreiem Ticket. Melden dürfen alle, das Formular fragt die Ticketart ab, damit sich die Fälle mit Beförderungspflicht in der Auswertung filtern lassen. Das Formular erfasst nur den Weg **zur** Schule.

URL: `meldung.stadtelternrat-magdeburg.de`

Alle anderen Adressen (`*.vercel.app`, Previews) sind Test-Adressen und senden `X-Robots-Tag: noindex, nofollow` (`src/proxy.ts`).

SEO: Titel, Beschreibung, Open Graph und Canonical stehen in `src/app/layout.tsx` und den Seiten, das Vorschaubild erzeugt `src/app/opengraph-image.tsx`, dazu `robots.ts` und `sitemap.ts`. Die Basisadresse kommt aus `src/lib/site.ts` und folgt der Produktionsadresse des Vercel-Projekts. Überschrift und Einleitung der Startseite werden auf dem Server gerendert, das Formular erst im Browser.

## Grundsätze

- Alles wird selbst gebaut. Keine WordPress-Plugins, keine Formular-SaaS, keine Drittanbieter-Widgets.
- Datensparsamkeit vor Komfort: Es wird nichts erhoben, was für die Auswertung nicht gebraucht wird. Kein Freitext, keine E-Mail, keine Namen, keine Adressen.
- Keine Cookies im öffentlichen Formular, kein Tracking, keine Analytics, keine Google-Dienste, kein CAPTCHA, keine externen Fonts oder CDNs.
- Mobile first. Die meisten Meldungen kommen morgens vom Handy.
- Ansprache in der UI immer mit "Sie". Der Absender ist "der Stadtelternrat Magdeburg", nicht "wir".
- Keine Em-Dashes in UI-Texten.
- In kleinen Schritten arbeiten: eine Phase (siehe unten) nach der anderen, jede Phase lauffähig und deploybar abschließen.

## Stack

- Next.js (App Router, TypeScript, strict)
- Tailwind CSS
- Postgres bei Neon, angelegt über die Neon-Integration im Vercel Marketplace (kein separates Neon-Konto), Region Frankfurt (`aws-eu-central-1`). Die Verbindungsvariablen (`DATABASE_URL` usw.) setzt Vercel automatisch im Projekt, lokal per `vercel env pull`.
- Drizzle ORM mit Migrationen im Repo
- Validierung mit zod, identische Schemas für Client und Server
- Hosting auf Vercel, Functions-Region `fra1`
- DNS bei Strato (CNAME auf Vercel), wie bei `schulmesse.stadtelternrat-magdeburg.de`

## Corporate Identity

- Farben: Nachtindigo `#1E1B4B` (Überschriften, Bedienelemente), Mint `#5DCAA5` und Gold `#EF9F27` (Akzente und Flächen), Lavendel `#E8E6F4` (Linien, Flächen), Anthrazit `#2B2B2B` (Fließtext). Der Hintergrund ist Weiß, nicht Warmweiß.
- Gestaltung nach dem CI-Redesign von stadtelternrat-magdeburg.de: weiche Karten mit feiner Lavendel-Linie und leichtem Schatten, Pillen-Buttons, kurze Mint-Linie unter Abschnittstiteln, Hinweiskästen mit goldener Kante. Die Bausteine stehen in `src/app/globals.css`.
- Logo: `src/assets/logo.svg` (Logo ohne Claim, auf den Inhalt zugeschnitten). Das Gelb im Logo ist `#FFC522`.
- Schrift: Outfit, selbst gehostet als WOFF2 über `next/font/local`. Bold 700 für Überschriften, Light 300 für Unterzeilen, Regular 400 für Fließtext.
- Kontraste nach WCAG 2.1 AA prüfen. Mint und Gold nie als Textfarbe auf Weiß.
- Footer: Link zu stadtelternrat-magdeburg.de, Impressum, Datenschutz, Quellenangabe der Fahrplandaten.

## Formularablauf

Jede Auswahl als große Buttons bzw. Chips, wo es wenige Optionen sind. Lange Listen (Schulen, Linien, Haltestellen) als durchsuchbare Auswahl. Kein Feld mit freier Texteingabe außer der Suche in Auswahllisten, der Uhrzeit und dem Datum bei "Anderer Tag".

### Felder

Es gibt keine Einstiegsfrage. Das Formular startet direkt mit dem ersten Feld.

| # | Feld | Werte | Pflicht | Hinweis |
|---|------|-------|---------|---------|
| 1 | Datum | Buttons "Heute", "Letzter Schultag", "Anderer Tag" | ja | siehe Datumslogik |
| 2 | Schule | Auswahl aus Schulliste | ja | |
| 3 | Schulbereich | "Grundschule", "Weiterführende Schule" | nur bei Schulen mit `level = both` | sonst aus der Schule abgeleitet |
| 4 | Schülerticket | "Kostenfreies Schülerticket", "9-Euro-Variante" | ja | kurzer Hilfetext: kostenfrei = Anspruch auf Schülerbeförderung |
| 5 | Betroffene Kinder | 1, 2, 3 oder mehr | ja | Standard 1 |
| 6 | Linie | Auswahl, nur MVB-Linien | ja | |
| 7 | Richtung | abhängig von der Linie, beschriftet mit Endhaltestelle | ja | |
| 8 | Einstiegshaltestelle | gefiltert auf Linie und Richtung | ja | |
| 9 | Zielhaltestelle | gefiltert auf Linie und Richtung, nach der Einstiegshaltestelle | ja | |
| 10 | Haltestelle, an der das Problem auftrat | gefiltert auf Linie und Richtung | ja | vorbelegt mit Einstiegshaltestelle |
| 11 | Planmäßige Abfahrt | Uhrzeit HH:MM | ja | Vorschläge aus dem Fahrplan zum Antippen, freie Eingabe bleibt möglich |
| 12 | Was ist passiert? | Fahrt fiel aus · Fahrzeug verspätet · Zu voll, Kind wurde nicht mitgenommen · Zu früh abgefahren · Anschluss verpasst · Ersatzverkehr fehlte · Sonstiges | ja | eine Auswahl |
| 13 | Wie stark verspätet? | unter 5 Min · 5 bis 15 Min · 15 bis 30 Min · über 30 Min | nur wenn 12 = "Fahrzeug verspätet" | |
| 14 | Zu spät in der Schule? | Nein, pünktlich · bis 15 Min · 15 bis 30 Min · über 30 Min · gar nicht angekommen | ja | |
| 15 | Wurden Sie informiert? | Anzeige an der Haltestelle · App · Durchsage · Keine Information | optional | |
| 16 | Datenschutz | Checkbox mit Link zur Datenschutzerklärung | ja | |

Bei einem Umstieg gilt: eine Meldung pro betroffener Fahrt. "Anschluss verpasst" ist dafür die passende Problemart.

### Datumslogik

- Gespeichert wird immer ein echtes Datum (`date`), nie "heute" oder "gestern".
- Berechnung immer in der Zeitzone `Europe/Berlin`, nie in UTC. Gilt für Client und Server.
- "Letzter Schultag" ist der letzte Werktag Mo bis Fr vor heute. Die Beschriftung ist dynamisch, montags also "Freitag".
- "Anderer Tag" öffnet einen Datumswähler: nur Mo bis Fr, nicht in der Zukunft. Nach hinten gibt es keine Grenze. Der native Wähler kann Wochenenden nicht sperren, sie werden mit einem Hinweis abgelehnt.
- Ferien und Feiertage werden in der ersten Version nicht berücksichtigt.
- Der Server prüft dieselben Regeln noch einmal.

### "Meine Strecke merken"

Opt-in-Checkbox "Meine Strecke auf diesem Gerät merken". Nur wenn aktiviert, werden Schule, Schulbereich, Schülerticket, Linie, Richtung, Einstiegs- und Zielhaltestelle im `localStorage` gespeichert und beim nächsten Aufruf vorbelegt. Nichts davon geht über die Meldung hinaus an den Server. Ein Link "Gespeicherte Strecke löschen" entfernt die Daten. Zugriffe auf `localStorage` in try/catch.

### Nach dem Absenden

Bestätigungsseite mit Dank und einem Button "Weitere Meldung" (z. B. für den Anschluss). Keine Meldungs-ID, keine Zusammenfassung mit Rückverfolgbarkeit.

## Datenschutz

- Keine Speicherung von IP-Adressen, User-Agent, Absendezeitpunkt oder sonstigen Metadaten an der Meldung. Gespeichert werden nur die Formularwerte.
- Alle Werte sind Schlüssel aus festen Listen. Der Server lehnt alles ab, was nicht in den Listen steht.
- Rate-Limit über einen gesalzenen SHA-256-Hash der IP. Der Salt wechselt täglich (abgeleitet aus einem Secret in den Env-Variablen und dem Datum). Die Hashes liegen in einer eigenen Tabelle ohne Bezug zu Meldungen und werden nach 24 Stunden gelöscht (Vercel Cron, täglich).
- Das öffentliche Formular setzt keine Cookies. Nur der Vorstandsbereich nutzt ein technisch notwendiges Session-Cookie.
- Keine Vercel Web Analytics, kein Speed Insights.
- Die Datenschutzerklärung nennt: Verantwortlicher (StER), Zweck, erhobene Felder, Vercel (Hosting, Server-Logs mit IP, Region Frankfurt), Neon (Datenbank, Frankfurt), localStorage bei "Strecke merken", Rate-Limit-Hash, Löschfristen, Betroffenenrechte. Der Text wird vom Vorstand freigegeben, bitte als Platzhalter mit klar markierten Lücken anlegen.

## Spam-Schutz

- Honeypot-Feld (z. B. `website`), per CSS versteckt, `tabindex=-1`, `autocomplete=off`. Ist es gefüllt, antwortet der Server mit Erfolg, speichert aber nichts.
- Mindestausfüllzeit: Das Formular trägt einen signierten Zeitstempel (HMAC). Absendungen unter 3 Sekunden werden wie beim Honeypot still verworfen.
- Rate-Limit: höchstens 5 Meldungen pro IP-Hash und Stunde, 20 pro Tag. Darüber freundliche Fehlermeldung. Anmeldeversuche im Vorstandsbereich: 10 pro Stunde, 30 pro Tag.
- Secrets: `APP_SECRET` (Formular-Zeitstempel, Salt des IP-Hashes, Sitzungssignatur) und `CRON_SECRET`.

## Datenmodell

```
schools            (static JSON im Repo, nicht in der DB)
  id, name, level: 'primary' | 'secondary' | 'both'

transit            (generiertes JSON im Repo, siehe GTFS)
  lines, directions, stops, stop sequences

reports
  id                uuid
  report_date       date
  school_id         text
  school_level      text   ('primary' | 'secondary')
  ticket_type       text   ('free' | 'nine_euro')
  children_count    text   ('1' | '2' | '3plus')
  line_id           text
  direction_id      text
  from_stop_id      text
  to_stop_id        text
  incident_stop_id  text
  scheduled_time    time
  problem_type      text
  vehicle_delay     text   nullable
  school_delay      text
  info_source       text   nullable
  gtfs_version      text   (Version des Fahrplandatensatzes beim Absenden)

rate_limits
  ip_hash, window_start, count
```

Kein `created_at` in `reports`.

## Fahrplandaten (GTFS)

- Quelle: Feed "ÖPNV Deutschland" von gtfs.de (`https://download.gtfs.de/germany/nv_free/latest.zip`), Datengrundlage DELFI e.V., Lizenz CC BY 4.0. Die Quellenangabe steht im Footer.
- Ein Skript (`scripts/import-gtfs.mts`, Aufruf `npm run import-gtfs`) lädt den Feed, filtert auf die Agency der MVB und schreibt `src/data/transit.json`. Die Dateien werden ins Repo committet, die App liest zur Laufzeit nichts aus GTFS.
- Phase 2 erzeugt nur Linien, Richtungen und Haltestellenfolgen je Richtung. Der Feed hat weder `direction_id` noch `trip_headsign`: Eine Richtung ist eine Endhaltestelle, an der mindestens 5 % der Fahrten einer Linie enden, beschriftet mit dem `stop_headsign`. Die Haltestellenfolge ist der häufigste Fahrtverlauf. Nachtlinien werden ausgelassen. Haltestellen mit mehreren Steigen (`parent_station`) sind zusammengefasst, ihre Kennung ist der Name als Slug.
- Soll-Abfahrten (`src/data/departures.json`, nur auf dem Server): je Richtung und Haltestelle die Abfahrten von 05:00 bis 10:59 Uhr als Regelfahrplan Montag bis Freitag. Der Feed reicht nur rund einen Monat voraus, gemeldet wird aber auch für zurückliegende Tage. Deshalb gibt es keinen Fahrplan je Datum: Eine Abfahrt zählt, wenn sie laut `calendar.txt` und `calendar_dates.txt` an mindestens der Hälfte der Werktage im Feed vorkommt.
- Das Skript wird manuell zum Fahrplanwechsel ausgeführt. README beschreibt den Ablauf.

## Vorstandsbereich

- Pfad `/vorstand`, geschützt per Login. Accounts als Liste in der Env-Variable `VORSTAND_ACCOUNTS` mit bcrypt-Hashes (`npm run hash-password -- name`), Session als signiertes HTTP-only-Cookie nur für `/vorstand`.
- Übersicht: Meldungen und Vorfälle nach Zeitraum, Linie, Haltestelle, Schule, Problemart und Ticketart.
- Filter "Nur Beförderungspflicht": zeigt und exportiert nur Meldungen mit kostenfreiem Schülerticket (Beförderungspflicht nach § 71 SchulG LSA).
- **Meldung vs. Vorfall:** Ein Vorfall ist die Gruppe aller Meldungen mit gleicher Linie, Richtung, Problem-Haltestelle, Datum und Soll-Abfahrt. Weil die Meldungen anonym sind, kann ein Vorfall mehrfach gemeldet werden. Gegenüber der MVB wird mit Vorfällen argumentiert, die Zahl der Meldungen zeigt die Zahl der betroffenen Familien.
- CSV-Export in zwei Varianten: alle Meldungen und aggregierte Vorfälle (mit Anzahl Meldungen und Summe betroffener Kinder). Spaltennamen auf Deutsch, Klarnamen statt IDs für Schulen, Linien und Haltestellen. UTF-8 mit BOM, Semikolon als Trennzeichen (Excel-tauglich).

## Phasen

1. **Gerüst und Formular:** Next.js-Projekt, CI, Formular mit allen Feldern, Bedingungen und Datumslogik, gespeist aus Test-JSON. Noch kein Speichern.
2. **GTFS-Import:** Skript, echte Linien, Richtungen und Haltestellen der MVB. Schulliste anlegen.
3. **Speichern:** Neon über die Vercel-Integration, Drizzle, Server Action bzw. Route Handler mit zod-Validierung, Honeypot, Mindestausfüllzeit, Rate-Limit, Cron für die Löschung.
4. **Vorstandsbereich:** Login, Übersicht, beide CSV-Exporte.
5. **Go-live:** Impressum, Datenschutzerklärung (vom Vorstand freigegeben), Domain, Test auf iOS und Android.
6. **Optional:** Vorschläge für Soll-Abfahrten aus dem Fahrplan.

Stand: Phasen 1 bis 4 und 6 sind umgesetzt und deployt. Offen ist Phase 5 (Go-live). Die Datenbank ist lokal nicht erreichbar, weil die Variablen in Vercel nur für Production und Preview gesetzt sind; Migrationen laufen beim Production-Build (`vercel.json`).

## Offene Punkte

- Rechtliche Formulierungen (Satzung, Schülerticket, § 71 SchulG LSA) vor Veröffentlichung gegen die aktuellen Unterlagen der Stadt prüfen.
- Schulliste (`src/data/schools.json`): Quellen sind die StER-Übersicht der weiterführenden Schulen und die Grundschul-Adressliste auf magdeburg.de. Offen ist die Kennzeichnung `both`: derzeit die zehn Förderschulen und die Freie Waldorfschule, das ist eine Annahme und muss geprüft werden.
- Impressum: Der Footer verlinkt wie bei der Schulmesse-App auf `stadtelternrat-magdeburg.de/impressum`.
- Datenschutzerklärung: Entwurf nach dem Vorbild der Schulmesse-App, noch nicht vom Vorstand freigegeben. Offen sind die Speicherdauer der Meldungen und die Angaben zu Vercel und Neon (Auftragsverarbeitung).
- Endgültige Formulierungen der Problemarten.
