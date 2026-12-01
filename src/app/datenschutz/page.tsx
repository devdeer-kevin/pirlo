import type { Metadata } from "next";

export const metadata: Metadata = { title: "Datenschutz" };

// Platzhalter. Der Text wird vom Vorstand freigegeben. Die Abschnitte
// beschreiben den geplanten Endzustand (Speicherung ab Phase 3).
export default function Datenschutz() {
  return (
    <article className="space-y-6">
      <h1 className="text-3xl leading-tight">Datenschutzerklärung</h1>
      <p className="hint-box">
        Platzhalter: Dieser Text ist ein Entwurf mit markierten Lücken. Er
        wird vor der Veröffentlichung vom Vorstand des Stadtelternrats
        Magdeburg geprüft und freigegeben.
      </p>

      <Section title="Verantwortlicher">
        <p>
          Stadtelternrat Magdeburg, [LÜCKE: Anschrift, Kontakt,
          vertretungsberechtigte Personen]
        </p>
      </Section>

      <Section title="Zweck">
        <p>
          Der Stadtelternrat Magdeburg sammelt anonyme Meldungen über Ausfälle
          und Störungen bei Bus und Straßenbahn auf dem Weg zur Schule. Die
          Meldungen werden ausgewertet und gesammelt an die MVB und die
          Landeshauptstadt Magdeburg übergeben. [LÜCKE: Rechtsgrundlage]
        </p>
      </Section>

      <Section title="Welche Angaben erhoben werden">
        <p>
          Gespeichert werden nur die Angaben aus dem Formular: Datum, Schule,
          Schulbereich, Art des Schülertickets, Anzahl der betroffenen Kinder,
          Linie, Richtung, Haltestellen, planmäßige Abfahrt, Art des Problems,
          Verspätung und Art der Information. Es gibt kein Freitextfeld. Namen,
          Adressen, E-Mail-Adressen, IP-Adressen und der Zeitpunkt des
          Absendens werden nicht mit der Meldung gespeichert.
        </p>
      </Section>

      <Section title="Hosting und Datenbank">
        <p>
          Die Website wird bei Vercel betrieben (Region Frankfurt). Vercel
          verarbeitet in Server-Protokollen technisch bedingt die IP-Adresse.
          Die Meldungen liegen in einer Datenbank bei Neon (Region Frankfurt).
          [LÜCKE: Anbieterangaben, Auftragsverarbeitung, Drittlandtransfer]
        </p>
      </Section>

      <Section title="Schutz vor Missbrauch">
        <p>
          Um massenhafte Falschmeldungen zu begrenzen, wird aus der IP-Adresse
          ein Prüfwert gebildet, der sich nicht zurückrechnen lässt und
          täglich wechselt. Er wird getrennt von den Meldungen gespeichert und
          nach 24 Stunden gelöscht.
        </p>
      </Section>

      <Section title="Cookies und Speicher im Browser">
        <p>
          Das Formular setzt keine Cookies und nutzt kein Tracking. Nur wenn
          Sie „Meine Strecke auf diesem Gerät merken“ aktivieren, werden
          Schule, Schulbereich, Schülerticket, Linie, Richtung und Haltestellen
          im Speicher Ihres Browsers abgelegt. Diese Daten bleiben auf Ihrem
          Gerät und lassen sich im Formular jederzeit löschen.
        </p>
      </Section>

      <Section title="Löschfristen">
        <p>[LÜCKE: Aufbewahrungsdauer der Meldungen]</p>
      </Section>

      <Section title="Ihre Rechte">
        <p>
          [LÜCKE: Betroffenenrechte, Beschwerderecht bei der Aufsichtsbehörde.
          Hinweis: Weil die Meldungen anonym sind, lassen sich einzelne
          Meldungen keiner Person zuordnen.]
        </p>
      </Section>
    </article>
  );
}

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="space-y-2">
      <h2 className="text-lg">{title}</h2>
      {children}
    </section>
  );
}
