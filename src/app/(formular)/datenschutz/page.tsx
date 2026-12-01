import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Datenschutz",
  description:
    "Datenschutzerklärung zum Meldeformular Schülerbeförderung des Stadtelternrats Magdeburg: anonyme Meldungen, keine Cookies, kein Tracking.",
  alternates: { canonical: "/datenschutz" },
};

// Aufbau und Angaben zum Verantwortlichen folgen der Datenschutzerklärung
// der Schulmesse-App (schulmesse.stadtelternrat-magdeburg.de/datenschutz).
// Änderungen am Formular, am Hosting oder an der Speicherung müssen hier
// nachgezogen werden.
export default function Datenschutz() {
  return (
    <article className="space-y-7">
      <div>
        <h1 className="text-3xl leading-tight">Datenschutzerklärung</h1>
        <p className="field-hint mt-2!">Stand: Dezember 2026</p>
      </div>

      <Section title="1. Geltungsbereich">
        <p>
          Diese Datenschutzerklärung gilt für das Meldeformular
          Schülerbeförderung des Stadtelternrats Magdeburg. Für die Website
          stadtelternrat-magdeburg.de gilt eine eigene Datenschutzerklärung.
        </p>
      </Section>

      <Section title="2. Verantwortlicher">
        <p>
          Stadtelternrat Magdeburg
          <br />
          Geschäftsstelle bei der Landeshauptstadt Magdeburg
          <br />
          Fachbereich Schule und Sport
          <br />
          Julius-Bremer-Straße 8–10
          <br />
          39104 Magdeburg
        </p>
        <p>
          Telefon: +49 (0) 391 540 30 01
          <br />
          E-Mail:{" "}
          <a className="text-link" href="mailto:vorstand@stadtelternrat-magdeburg.de">
            vorstand@stadtelternrat-magdeburg.de
          </a>
        </p>
      </Section>

      <Section title="3. Zweck des Meldeformulars">
        <p>
          Eltern melden hier, wenn ihr Kind wegen eines Ausfalls oder einer
          Störung bei Bus oder Straßenbahn der Magdeburger Verkehrsbetriebe
          (MVB) nicht pünktlich zur Schule gekommen ist. Der Stadtelternrat
          Magdeburg wertet die Meldungen aus und übergibt die Ergebnisse
          gesammelt an die MVB und die Landeshauptstadt Magdeburg, die nach
          § 71 SchulG LSA Träger der Schülerbeförderung ist.
        </p>
      </Section>

      <Section title="4. Welche Angaben eine Meldung enthält">
        <p>
          Das Formular ist anonym. Es fragt weder Namen noch Adresse, E-Mail
          oder Telefonnummer ab und hat kein Feld für freien Text. Gespeichert
          werden nur diese Angaben:
        </p>
        <ul className="list-disc space-y-1 pl-5">
          <li>Datum der Fahrt</li>
          <li>Schule und Schulbereich</li>
          <li>Art des Schülertickets und Zahl der betroffenen Kinder</li>
          <li>Linie, Richtung, Einstiegs-, Ziel- und Problem-Haltestelle</li>
          <li>planmäßige Abfahrt</li>
          <li>Art des Problems und Dauer der Verspätung</li>
          <li>ob und wie Sie über die Störung informiert wurden</li>
          <li>Stand der verwendeten Fahrplandaten</li>
        </ul>
        <p>
          Mit der Meldung werden weder Ihre IP-Adresse noch der Zeitpunkt des
          Absendens noch Angaben zu Ihrem Gerät oder Browser gespeichert. Der
          Stadtelternrat Magdeburg kann eine Meldung deshalb keiner Person
          zuordnen.
        </p>
        <p>
          Soweit die Angaben im Einzelfall dennoch einen Bezug zu einer Person
          haben können, beruht die Verarbeitung auf Ihrer Einwilligung, die Sie
          vor dem Absenden erteilen (Art. 6 Abs. 1 lit. a DSGVO).
        </p>
      </Section>

      <Section title="5. Weitergabe und Speicherdauer">
        <p>
          An die MVB und die Landeshauptstadt Magdeburg gehen ausschließlich
          die oben genannten Angaben und daraus gebildete Auswertungen.
        </p>
        <p>
          Die Meldungen bleiben gespeichert, solange der Stadtelternrat
          Magdeburg sie für die Auswertung und für Gespräche mit der MVB und
          der Stadt benötigt.
        </p>
      </Section>

      <Section title="6. Hosting">
        <p>
          Das Meldeformular wird bei Vercel Inc. (USA) betrieben, die
          Verarbeitung der Meldungen läuft in der Region Frankfurt am Main.
          Beim Aufruf der Seiten verarbeitet Vercel technisch bedingt Ihre
          IP-Adresse, Datum und Uhrzeit, die aufgerufene Seite sowie Browser
          und Betriebssystem, um die Seiten auszuliefern und den Betrieb
          abzusichern. Diese Protokolldaten sind von den Meldungen getrennt.
        </p>
        <p>
          Rechtsgrundlage ist Art. 6 Abs. 1 lit. f DSGVO. Das berechtigte
          Interesse liegt im sicheren und zuverlässigen Betrieb des Angebots.
          Mit Vercel besteht ein Vertrag über die Auftragsverarbeitung. Vercel
          ist nach dem EU-US Data Privacy Framework zertifiziert (Art. 45
          DSGVO).
        </p>
      </Section>

      <Section title="7. Datenbank">
        <p>
          Die Meldungen liegen in einer Datenbank des Anbieters Neon, die über
          Vercel eingebunden ist. Standort der Datenbank ist Frankfurt am
          Main.
        </p>
      </Section>

      <Section title="8. Schutz vor Missbrauch">
        <p>
          Um massenhafte Falschmeldungen zu begrenzen, zählt das Formular, wie
          viele Meldungen von einem Anschluss kommen. Dafür wird aus Ihrer
          IP-Adresse und einem geheimen, täglich wechselnden Zusatz ein
          Prüfwert gebildet. Aus dem Prüfwert lässt sich die IP-Adresse nicht
          zurückrechnen. Er wird getrennt von den Meldungen gespeichert, hat
          keinen Bezug zu einer einzelnen Meldung und wird nach 24 Stunden
          gelöscht.
        </p>
        <p>
          Zusätzlich prüft das Formular mit einem unsichtbaren Feld und einer
          Mindestzeit für das Ausfüllen, ob ein Mensch die Meldung absendet.
          Dabei entstehen keine weiteren Daten über Sie.
        </p>
        <p>
          Rechtsgrundlage ist Art. 6 Abs. 1 lit. f DSGVO. Das berechtigte
          Interesse liegt darin, die Auswertung vor Verfälschung zu schützen.
        </p>
      </Section>

      <Section title="9. Cookies, Reichweitenmessung und Schriften">
        <p>
          Das Meldeformular setzt keine Cookies. Es gibt keine
          Reichweitenmessung, kein Tracking und keine eingebundenen Inhalte
          anderer Anbieter. Die Schrift wird mit dem Formular ausgeliefert und
          nicht von einem Drittanbieter geladen.
        </p>
      </Section>

      <Section title="10. „Meine Strecke merken“">
        <p>
          Nur wenn Sie „Meine Strecke auf diesem Gerät merken“ ankreuzen,
          legt das Formular Schule, Schulbereich, Schülerticket, Linie,
          Richtung sowie Einstiegs- und Zielhaltestelle im Speicher Ihres
          Browsers ab. Diese Angaben bleiben auf Ihrem Gerät und werden nicht
          gesondert übertragen. Mit „Gespeicherte Strecke löschen“ im
          Formular entfernen Sie sie jederzeit.
        </p>
        <p>
          Die Speicherung erfolgt auf Ihren ausdrücklichen Wunsch und ist
          dafür unbedingt erforderlich (§ 25 Abs. 2 Nr. 2 TDDDG).
        </p>
      </Section>

      <Section title="11. Fahrplandaten und externe Links">
        <p>
          Linien, Haltestellen und Abfahrtszeiten sind im Formular hinterlegt.
          Beim Ausfüllen wird dafür kein anderer Anbieter abgefragt. Das
          Formular verlinkt auf stadtelternrat-magdeburg.de sowie in der
          Quellenangabe auf gtfs.de und creativecommons.org. Daten gehen an
          diese Anbieter erst, wenn Sie einen Link antippen.
        </p>
      </Section>

      <Section title="12. Vorstandsbereich">
        <p>
          Die Auswertung ist nur für angemeldete Mitglieder des Vorstands
          zugänglich. Nach der Anmeldung setzt dieser Bereich ein technisch
          notwendiges Cookie für die Sitzung, das 8 Stunden gilt (§ 25 Abs. 2
          Nr. 2 TDDDG). Anmeldeversuche werden mit demselben Prüfwert begrenzt
          wie Meldungen. Besucherinnen und Besucher des Meldeformulars sind
          davon nicht betroffen.
        </p>
      </Section>

      <Section title="13. Ihre Rechte">
        <p>
          Sie haben das Recht auf Auskunft (Art. 15 DSGVO), Berichtigung
          (Art. 16 DSGVO), Löschung (Art. 17 DSGVO), Einschränkung der
          Verarbeitung (Art. 18 DSGVO) und Datenübertragbarkeit (Art. 20
          DSGVO). Einer Verarbeitung auf Grundlage von Art. 6 Abs. 1 lit. f
          DSGVO können Sie widersprechen (Art. 21 DSGVO). Eine erteilte
          Einwilligung können Sie für die Zukunft widerrufen (Art. 7 Abs. 3
          DSGVO).
        </p>
        <p>
          Weil die Meldungen anonym gespeichert werden, kann der
          Stadtelternrat Magdeburg eine einzelne Meldung nachträglich nicht
          einer Person zuordnen und deshalb auch nicht heraussuchen, ändern
          oder löschen.
        </p>
        <p>
          Sie können sich außerdem bei einer Aufsichtsbehörde beschweren.
          Zuständig ist der Landesbeauftragte für den Datenschutz
          Sachsen-Anhalt.
        </p>
      </Section>

      <Section title="14. Verschlüsselung">
        <p>
          Das Meldeformular wird ausschließlich verschlüsselt über HTTPS
          ausgeliefert.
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
    <section className="space-y-3">
      <h2 className="text-lg">{title}</h2>
      {children}
    </section>
  );
}
