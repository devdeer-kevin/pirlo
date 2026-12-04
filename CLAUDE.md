# Meldeformular Schülerbeförderung (StER Magdeburg)

Anonymes Meldeformular des Stadtelternrats Magdeburg (StER). Eltern melden, wenn ihr Kind wegen eines Ausfalls oder einer Störung bei Bus oder Straßenbahn der MVB nicht pünktlich zur Schule oder nach der Schule nicht pünktlich nach Hause bzw. zum Hort gekommen ist. Der Stadtelternrat wertet die Meldungen aus. An die MVB bzw. die Stadt gehen ausschließlich Auswertungen, in denen Meldungen zusammengefasst sind, keine einzelnen Meldungen.

Rechtlicher Hintergrund: Nach § 71 SchulG LSA ist die Landeshauptstadt Magdeburg Träger der Schülerbeförderung und muss anspruchsberechtigte Schülerinnen und Schüler unter zumutbaren Bedingungen zur Schule befördern. Wer anspruchsberechtigt ist, regelt die Satzung über die Schülerbeförderung der Landeshauptstadt Magdeburg. Seit dem Schuljahr 2023/24 gibt es das "Schülerticket Magdeburg" für alle Schülerinnen und Schüler mit Wohnsitz und Schule in Magdeburg: kostenfrei für Anspruchsberechtigte, als 9-Euro-Variante für alle anderen. Die Beförderungspflicht der Stadt gilt nur für die Kinder mit kostenfreiem Ticket. Melden dürfen alle, das Formular fragt die Ticketart ab, damit sich die Fälle mit Beförderungspflicht in der Auswertung filtern lassen. Das Formular erfasst beide Wege: zur Schule und nach Hause bzw. zum Hort (Feld "Weg").

URL: `meldung.stadtelternrat-magdeburg.de`

Alle anderen Adressen (`*.vercel.app`, Previews) sind Test-Adressen und senden `X-Robots-Tag: noindex, nofollow` (`src/proxy.ts`).

SEO: Titel, Beschreibung, Open Graph und Canonical stehen in `src/app/layout.tsx` und den Seiten, das Vorschaubild erzeugt `src/app/opengraph-image.tsx`, dazu `robots.ts` und `sitemap.ts`. Die Basisadresse kommt aus `src/lib/site.ts` und folgt der Produktionsadresse des Vercel-Projekts. Überschrift und Einleitung der Startseite werden auf dem Server gerendert, das Formular erst im Browser.

## Grundsätze

- Alles wird selbst gebaut. Keine WordPress-Plugins, keine Formular-SaaS, keine Drittanbieter-Widgets.
- Datensparsamkeit vor Komfort: Es wird nichts erhoben, was für die Auswertung nicht gebraucht wird. Kein Freitext, keine E-Mail, keine Namen, keine Adressen.
- Keine Cookies im öffentlichen Formular, kein Tracking, keine Google-Dienste, kein CAPTCHA, keine externen Fonts oder CDNs. Einzige Ausnahme bei der Reichweitenmessung: Vercel Web Analytics (cookielos, siehe Datenschutz).
- Mobile first. Die meisten Meldungen kommen morgens vom Handy.
- Ansprache in der UI immer mit "Sie". Der Absender ist "der Stadtelternrat Magdeburg", nicht "wir".
- Das Formular richtet sich an Eltern. Betroffen ist immer "Ihr Kind", nie "Sie oder Ihr Kind" (entschieden am 02.12.2026).
- Keine Em-Dashes in UI-Texten.
- In kleinen Schritten arbeiten: eine Phase (siehe unten) nach der anderen, jede Phase lauffähig und deploybar abschließen.

## Stack

- Next.js (App Router, TypeScript, strict)
- Tailwind CSS
- Postgres bei Neon, angelegt über die Neon-Integration im Vercel Marketplace (kein separates Neon-Konto), Region Frankfurt (`aws-eu-central-1`). Die Verbindungsvariablen (`DATABASE_URL` usw.) setzt Vercel automatisch im Projekt, lokal per `vercel env pull`.
- Drizzle ORM mit Migrationen im Repo
- Validierung mit zod, identische Schemas für Client und Server
- Hosting auf Vercel (Plan Hobby), Functions-Region `fra1`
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
| 2 | Weg | Buttons "Zur Schule", "Nach Hause bzw. zum Hort" | ja | keine Vorbelegung, belegt die für den Weg gespeicherte Strecke vor |
| 3 | Schule | Auswahl aus Schulliste | ja | |
| 4 | Schulbereich | "Grundschule", "Weiterführende Schule" | nur bei Schulen mit `level = both` | sonst aus der Schule abgeleitet |
| 5 | Schülerticket | "Kostenfreies Schülerticket", "9-Euro-Variante" | ja | kurzer Hilfetext: kostenfrei = Anspruch auf Schülerbeförderung |
| 6 | Betroffene Kinder | 1, 2, 3 oder mehr | ja | Standard 1 |
| 7 | Linie | Auswahl, nur MVB-Linien | ja | |
| 8 | Richtung | abhängig von der Linie, beschriftet mit Endhaltestelle | ja | |
| 9 | Einstiegshaltestelle | gefiltert auf Linie und Richtung | ja | |
| 10 | Zielhaltestelle | gefiltert auf Linie und Richtung, nach der Einstiegshaltestelle | ja | |
| 11 | Haltestelle, an der das Problem auftrat | gefiltert auf Linie und Richtung | ja | vorbelegt mit Einstiegshaltestelle |
| 12 | Planmäßige Abfahrt | Uhrzeit HH:MM | ja | freie Eingabe zuerst, darunter die nächstgelegenen Abfahrten aus dem Fahrplan zum Antippen, auf Wunsch alle. Zur Schule die Abfahrten vor 11:00 Uhr, für den Heimweg die ab 11:00 Uhr |
| 13 | Was ist passiert? | Fahrt fiel aus · Fahrzeug verspätet · Fahrt endete vorzeitig · Zu voll, Kind wurde nicht mitgenommen · Zu früh abgefahren · Anschluss verpasst · Ersatzverkehr fehlte · Sonstiges | ja | eine Auswahl |
| 14 | Wie stark verspätet? | unter 5 Min · 5 bis 15 Min · 15 bis 30 Min · über 30 Min | nur wenn 13 = "Fahrzeug verspätet" | |
| 15 | Wie viel später angekommen? | Pünktlich · bis 15 Min · 15 bis 30 Min · über 30 Min · Gar nicht angekommen | ja | neutral formuliert, keine Bedingung abhängig vom Weg |
| 16 | Wurden Sie informiert? | Anzeige an der Haltestelle · App · Durchsage · Keine Information | optional | |
| 17 | Datenschutz | Checkbox "Ich habe die Datenschutzerklärung zur Kenntnis genommen." mit Link | ja | Kenntnisnahme, keine Einwilligung (`privacyAcknowledged`, wird geprüft, nicht gespeichert) |

Bei einem Umstieg gilt: eine Meldung pro betroffener Fahrt. "Anschluss verpasst" ist dafür die passende Problemart.

### Datumslogik

- Gespeichert wird immer ein echtes Datum (`date`), nie "heute" oder "gestern".
- Berechnung immer in der Zeitzone `Europe/Berlin`, nie in UTC. Gilt für Client und Server.
- "Letzter Schultag" ist der letzte Werktag Mo bis Fr vor heute. Die Beschriftung ist dynamisch, montags also "Freitag".
- "Anderer Tag" öffnet einen Datumswähler: nur Mo bis Fr, nicht in der Zukunft. Der native Wähler kann Wochenenden nicht sperren, sie werden mit einem Hinweis abgelehnt.
- Frühester zulässiger Tag ist der Tag nach dem Stichtag des Löschlaufs, also der 1. August des laufenden Schuljahres, und nie vor dem 1. Januar 2026 (`earliestReportDate` und `FIRST_REPORT_DATE` in `src/lib/retention.ts`). Bis zum ersten Löschlauf am 1. August 2027 ist das der 1. Januar 2026. So nimmt das Formular nie einen Tag an, den der Löschlauf gleich wieder entfernt. Liegt der letzte Werktag vor dieser Grenze (Anfang August), entfällt der Button "Letzter Schultag".
- Verlauf der Grenze: Im ersten Entwurf 14 Tage, am 30.11.2026 auf Wunsch ganz entfernt, am 02.12.2026 mit der Löschfrist wieder eingeführt, am 03.12.2026 durch den Start am 01.01.2026 ersetzt (keine Tagesgrenze mehr).
- Ferien und Feiertage werden in der ersten Version nicht berücksichtigt.
- Der Server prüft dieselben Regeln noch einmal.

### "Meine Strecke merken"

Opt-in-Checkbox "Meine Strecke auf diesem Gerät merken". Nur wenn aktiviert, werden Schule, Schulbereich, Schülerticket, Linie, Richtung, Einstiegs- und Zielhaltestelle im `localStorage` gespeichert. Nichts davon geht über die Meldung hinaus an den Server. Zugriffe auf `localStorage` in try/catch.

- Pro Weg ein eigener Eintrag, also zwei Keys: `ster-meldung-strecke-to_school` und `ster-meldung-strecke-from_school` (`src/lib/saved-route.ts`). Gespeichert wird beim Absenden unter dem Weg der Meldung.
- Beim Aufruf ist nichts vorbelegt. Erst mit der Wahl des Wegs setzt das Formular die dazu gespeicherte Strecke ein. Ist für den Weg nichts gespeichert, bleiben die Felder leer; beim Wechsel zwischen den Wegen wird nichts übernommen.
- "Gespeicherte Strecke löschen" entfernt beide Einträge, dazu den Key `ster-meldung-strecke` aus der Zeit vor der Trennung nach Weg.

### Nach dem Absenden

Bestätigungsseite mit Dank und einem Button "Weitere Meldung" (z. B. für den Anschluss). Keine Meldungs-ID, keine Zusammenfassung mit Rückverfolgbarkeit.

## Datenschutz

- Keine Speicherung von IP-Adressen, User-Agent, Absendezeitpunkt oder sonstigen Metadaten an der Meldung. Gespeichert werden nur die Formularwerte.
- Alle Werte sind Schlüssel aus festen Listen. Der Server lehnt alles ab, was nicht in den Listen steht.
- Rate-Limit über einen gesalzenen SHA-256-Hash der IP. Der Salt wechselt täglich (abgeleitet aus einem Secret in den Env-Variablen und dem Datum). Die Hashes liegen in einer eigenen Tabelle ohne Bezug zu Meldungen. Der tägliche Cron löscht Zeilen, die älter als 24 Stunden sind; ein Prüfwert ist damit spätestens am übernächsten Tag gelöscht. So steht es auch in der Datenschutzerklärung. Eine Angabe in Stunden wäre nicht gedeckt, weil Vercel den Cron im Hobby-Plan nicht minutengenau startet.
- Rechtsgrundlage für alle Verarbeitungen mit Personenbezug ist Art. 6 Abs. 1 lit. f DSGVO. Die Pflicht-Checkbox am Ende des Formulars ist eine Kenntnisnahme, keine Einwilligung.
- Weitergabe: Einzelne Meldungen werden nicht weitergegeben. An MVB und Stadt gehen nur Auswertungen. Der CSV-Export "alle Meldungen" ist nur für den internen Gebrauch und nur angemeldet im Vorstandsbereich erreichbar.
- Löschfrist für Meldungen: Ein Schuljahr endet am 31. Juli. Ab dem 1. August löscht derselbe tägliche Cron (`/api/cron/cleanup`, kein zweiter Cron-Eintrag) alle Meldungen mit `report_date` bis zum 31. Juli desselben Jahres, berechnet in `Europe/Berlin`. Der Stichtag kommt aus `reportRetention` in `src/lib/retention.ts`. Ausnahme zum Start: Der erste Zeitraum reicht vom 01.01.2026 bis zum 31.07.2027 und wird erstmals am 1. August 2027 gelöscht (`FIRST_DELETION`), vorher löscht der Cron keine Meldung. Auswertungen bleiben erhalten.
- Das öffentliche Formular setzt keine Cookies. Nur der Vorstandsbereich nutzt ein technisch notwendiges Session-Cookie.
- Vercel Web Analytics nur auf den öffentlichen Seiten (`src/components/web-analytics.tsx`, eingebunden im Layout `(formular)`), nicht im Vorstandsbereich. `beforeSend` entfernt Suchparameter und Anker aus der URL. Formularwerte gehen nie an Analytics, es gibt keine Custom Events. Kein Speed Insights.
- Web Analytics muss im Vercel-Dashboard für das Projekt aktiviert sein, sonst liefert `/_vercel/insights/script.js` 404.
- Die Datenschutzerklärung (`src/app/(formular)/datenschutz/page.tsx`) nennt: Verantwortlicher (StER), Zweck, erhobene Felder, Vercel (Hosting, Laufzeitprotokolle höchstens einen Tag, Region Frankfurt; im Hobby-Plan gibt es keinen Vertrag über die Auftragsverarbeitung, der Text nennt deshalb keinen), Neon (Dienst der Databricks, Inc. (USA), Datenbank in Frankfurt, Vertrag über die Auftragsverarbeitung mit Databricks), Vercel Web Analytics (Abschnitt 9), localStorage bei "Strecke merken", Rate-Limit-Hash, Löschfristen, Betroffenenrechte mit Hinweis auf Art. 11 DSGVO. Ändert sich der Code an einer dieser Stellen, muss der Text nachgezogen werden.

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
  trip_type         text   ('to_school' | 'from_school')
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
  arrival_delay     text   (wie viel später angekommen, für beide Wege)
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
- Ausnahme Schulfahrten (`SCHOOL_BRANCHES` in `scripts/import-gtfs.mts`): Äste, die nur zu Schulbeginn und Schulschluss bedient werden, bleiben unter 5 %. Sie stehen ausdrücklich in der Liste, werden immer eine Richtung, und Fahrten, die dort beginnen, ergänzen die Haltestellenfolge ihrer Richtung (Ast am Anfang). Eine allgemeine Regel gibt es nicht, weil sie auch die Ein- und Ausrückfahrten der Straßenbahnen zu den Betriebshöfen aufnehmen würde. Fehlt ein Eintrag im Feed, warnt das Skript.
- Soll-Abfahrten (`src/data/departures.json`, nur auf dem Server): je Richtung und Haltestelle die Abfahrten von 05:00 bis 18:59 Uhr als Regelfahrplan Montag bis Freitag. Die Uhrzeit wird frei eingegeben, die Abfahrten sind eine Hilfe: Zur eingegebenen Zeit zeigt das Formular die nächstgelegenen zum Antippen, auf Wunsch alle. Das Formular teilt die Liste nach dem Weg: zur Schule die Abfahrten vor 11:00 Uhr, für den Heimweg die ab 11:00 Uhr (`HOME_DEPARTURES_FROM` in `src/components/report-form.tsx`). Beim Wechsel des Wegs wird die gewählte Abfahrt geleert. Der Feed reicht nur rund einen Monat voraus, gemeldet wird aber auch für zurückliegende Tage. Deshalb gibt es keinen Fahrplan je Datum: Eine Abfahrt zählt, wenn sie laut `calendar.txt` und `calendar_dates.txt` an mindestens der Hälfte der Werktage im Feed vorkommt.
- Das Skript wird manuell zum Fahrplanwechsel ausgeführt. README beschreibt den Ablauf.

## Vorstandsbereich

- Pfad `/vorstand`, geschützt per Login. Accounts als Liste in der Env-Variable `VORSTAND_ACCOUNTS` mit bcrypt-Hashes (`npm run hash-password -- name`), Session als signiertes HTTP-only-Cookie nur für `/vorstand`.
- Übersicht: Meldungen und Vorfälle nach Zeitraum, Weg, Linie, Haltestelle, Schule, Problemart und Ticketart.
- Anzeige "Löschung der Meldungen in X Tagen (am 1. August JJJJ)", gezählt bis zum nächsten 1. August, auf dem Server in `Europe/Berlin` (`retentionNotice`, derselbe Stichtag wie im Löschlauf). Bei 1 "morgen", bei 0 "heute". Bei 30 Tagen oder weniger in Gold und mit dem Zusatz "Auswertung für das Schuljahr vorher exportieren."
- Filter "Nur Beförderungspflicht": zeigt und exportiert nur Meldungen mit kostenfreiem Schülerticket (Beförderungspflicht nach § 71 SchulG LSA).
- **Meldung vs. Vorfall:** Ein Vorfall ist die Gruppe aller Meldungen mit gleicher Linie, Richtung, Problem-Haltestelle, Datum und Soll-Abfahrt. Der Weg gehört nicht zur Definition. Weil die Meldungen anonym sind, kann ein Vorfall mehrfach gemeldet werden. Gegenüber der MVB wird mit Vorfällen argumentiert, die Zahl der Meldungen zeigt die Zahl der betroffenen Familien.
- CSV-Export in zwei Varianten: alle Meldungen und aggregierte Vorfälle (mit Anzahl Meldungen und Summe betroffener Kinder). Beide enthalten die Spalte "Weg". Spaltennamen auf Deutsch, Klarnamen statt IDs für Schulen, Linien und Haltestellen. UTF-8 mit BOM, Semikolon als Trennzeichen (Excel-tauglich).

## Phasen

1. **Gerüst und Formular:** Next.js-Projekt, CI, Formular mit allen Feldern, Bedingungen und Datumslogik, gespeist aus Test-JSON. Noch kein Speichern.
2. **GTFS-Import:** Skript, echte Linien, Richtungen und Haltestellen der MVB. Schulliste anlegen.
3. **Speichern:** Neon über die Vercel-Integration, Drizzle, Server Action bzw. Route Handler mit zod-Validierung, Honeypot, Mindestausfüllzeit, Rate-Limit, Cron für die Löschung.
4. **Vorstandsbereich:** Login, Übersicht, beide CSV-Exporte.
5. **Go-live:** Impressum, Datenschutzerklärung (vom Vorstand freigegeben), Domain, Test auf iOS und Android.
6. **Optional:** Vorschläge für Soll-Abfahrten aus dem Fahrplan.

Stand: Phasen 1 bis 4 und 6 sind umgesetzt und deployt. Offen ist Phase 5 (Go-live). Die Datenbank ist lokal nicht erreichbar, weil die Variablen in Vercel nur für Production und Preview gesetzt sind; Migrationen laufen beim Production-Build (`vercel.json`).

## Entscheidungen und Backlog

### Entscheidungen

**Schulform als eigenes Feld: nicht umsetzen**
- Datum: 02.12.2026
- Herkunft: erstes Testfeedback. Gefragt wurde, ob nach der Schule auch die Schulform abgefragt werden muss.
- Entscheidung: Nein. Nachgefragt wird weiterhin nur der Schulbereich bei Schulen mit `level = both`.
- Begründung: Die Schulform ergibt sich aus der Schule. Ein eigenes Feld würde etwas abfragen, das schon bekannt ist (Datensparsamkeit, kürzeres Formular).

**Heimweg: zunächst zurückgestellt, dann doch umgesetzt**
- Datum: 02.12.2026
- Herkunft: erstes Testfeedback. Gewünscht wurde, auch Probleme auf dem Heimweg melden zu können (genannt wurden die Linien 58 und 9).
- Erste Entscheidung: Für Version 1 nicht umsetzen, Bedarf nach dem Start prüfen.
- Geänderte Entscheidung (ebenfalls 02.12.2026): Der Heimweg wird schon jetzt abgefragt. Umgesetzt sind das Feld "Weg" (`trip_type`), die neutral formulierte Folgenfrage "Wie viel später angekommen?" (`arrival_delay`), "Meine Strecke merken" getrennt nach Weg sowie Weg als Filter und CSV-Spalte in der Auswertung.

**§ 71 SchulG LSA und der Heimweg: keine Prüfung nötig**
- Datum: 02.12.2026
- Herkunft: Rückfrage nach der Erweiterung um den Heimweg, ob Anspruch und Beförderungspflicht für Heimweg und Hort gleich gelten.
- Entscheidung: Für das Formular unerheblich. Der Hinweis zu § 71 bleibt, wie er ist, die TODO-Markierungen sind entfernt.
- Begründung: Entscheidend ist, dass sich die Wege in der Auswertung trennen lassen. Das leisten der Filter "Weg" und die Spalte "Weg" in beiden CSV-Exporten, auch zusammen mit "Nur Beförderungspflicht".

**Abfahrtsvorschläge für den Heimweg**
- Datum: 03.12.2026
- Entscheidung: Der Import liefert die Soll-Abfahrten von 05:00 bis 18:59 Uhr, das Formular zeigt sie auch für "Nach Hause bzw. zum Hort".
- Begründung: Frei getippte Uhrzeiten zerlegen einen Vorfall in mehrere (13:40, 13:42, 13:45). Mit der Liste wählen alle dieselbe Fahrt.

**Start am 01.01.2026 und erste Löschung 2027**
- Datum: 03.12.2026
- Entscheidung: Gemeldet werden kann für jeden Werktag ab dem 01.01.2026, die 14-Tage-Grenze entfällt. Der erste Zeitraum (01.01.2026 bis 31.07.2027) wird gemeinsam am 1. August 2027 gelöscht, danach gilt wieder die jährliche Löschung. Die Datenschutzerklärung nennt das.
- Begründung: Der reguläre Löschlauf hätte Meldungen bis zum 31.07.2026 sofort wieder gelöscht.

**Uhrzeit frei eingeben, Fahrplan als Hilfe**
- Datum: 03.12.2026
- Entscheidung: Das Uhrzeitfeld steht immer zuerst. Darunter erscheinen die Abfahrten laut Fahrplan um die eingegebene Zeit zum Antippen, auf Wunsch alle. Vorher war die Abfahrtsliste das Hauptfeld und die freie Eingabe hinter einem Link.

**Vercel Web Analytics: einbauen**
- Datum: 04.12.2026
- Entscheidung: Die öffentlichen Seiten nutzen Vercel Web Analytics. Vorher galt "keine Analytics".
- Umsetzung: `@vercel/analytics`, nur im Layout `(formular)`, URLs ohne Suchparameter und Anker, keine Custom Events. Datenschutzerklärung Abschnitt 9 nennt die übermittelten Angaben und Art. 6 Abs. 1 lit. f DSGVO.
- Offen: Text vom Vorstand freigeben lassen; im Hobby-Plan gibt es auch dafür keinen Vertrag über die Auftragsverarbeitung mit Vercel.

**Schulfahrten der Linie 66 zur Reform**
- Datum: 04.12.2026
- Herkunft: Testfeedback. Bus 66 fährt stündlich zum Bördepark, nur zu Schulbeginn und Schulschluss zur Reform, W.-Seelenbinder-Str. Im Formular gab es nur die Richtung Bördepark West.
- Ursache: Die Schulfahrten (Mo bis Fr 06:55, 12:55, 14:55 ab Westerhüsen, zurück 07:22, 13:22, 15:22) sind rund 3 % der Fahrten und lagen unter der 5-%-Schwelle für Richtungen.
- Entscheidung: Ausdrückliche Liste `SCHOOL_BRANCHES` im Import statt einer allgemeinen Regel. Linie 66 hat jetzt die Richtung "Reform, W.-Seelenbinder-Str.", die Richtung Westerhüsen beginnt mit dem Ast ab Reform. Andere Linien sind unverändert.
- Bekannte Unschärfe: In der Richtung Westerhüsen lässt sich ab Reform auch Bördepark als Ziel wählen, weil eine Richtung eine einfache Haltestellenfolge ist.

### Backlog

- Derzeit leer.

## Offene Punkte

- Rechtliche Formulierungen (Satzung, Schülerticket, § 71 SchulG LSA) vor Veröffentlichung gegen die aktuellen Unterlagen der Stadt prüfen.
- Schulliste (`src/data/schools.json`): Quellen sind die StER-Übersicht der weiterführenden Schulen und die Grundschul-Adressliste auf magdeburg.de. Offen ist die Kennzeichnung `both`: derzeit die zehn Förderschulen und die Freie Waldorfschule, das ist eine Annahme und muss geprüft werden.
- Impressum: Der Footer verlinkt wie bei der Schulmesse-App auf `stadtelternrat-magdeburg.de/impressum`.
- Datenschutzerklärung: am 02.12.2026 nach Vorgabe überarbeitet (Rechtsgrundlage Art. 6 Abs. 1 lit. f, Weitergabe nur als Auswertung, Löschung am 1. August, kein Vertrag über die Auftragsverarbeitung mit Vercel im Hobby-Plan, Neon als Dienst der Databricks, Inc.).
- Endgültige Formulierungen der Problemarten.
