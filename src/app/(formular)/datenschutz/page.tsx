import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Datenschutz",
  description:
    "Datenschutzerklärung zum Meldeformular Schülerbeförderung des Stadtelternrats Magdeburg: anonyme Meldungen, keine Cookies, Reichweitenmessung ohne Cookies.",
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
          (MVB) nicht pünktlich zur Schule oder nach der Schule nicht
          pünktlich nach Hause bzw. zum Hort gekommen ist. Der Stadtelternrat
          Magdeburg wertet die Meldungen aus. An die MVB und die
          Landeshauptstadt Magdeburg, die nach § 71 SchulG LSA Träger der
          Schülerbeförderung ist, gehen ausschließlich Auswertungen, keine
          einzelnen Meldungen.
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
          <li>Weg: zur Schule oder nach Hause bzw. zum Hort</li>
          <li>Schule und Schulbereich</li>
          <li>Art des Schülertickets und Zahl der betroffenen Kinder</li>
          <li>Linie, Richtung, Einstiegs-, Ziel- und Problem-Haltestelle</li>
          <li>planmäßige Abfahrt</li>
          <li>Art des Problems, Verspätung des Fahrzeugs und wie viel später die Ankunft war</li>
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
          Soweit Angaben im Einzelfall dennoch einen Bezug zu einer Person
          haben können, beruht die Verarbeitung auf Art. 6 Abs. 1 lit. f
          DSGVO. Das berechtigte Interesse liegt darin, Störungen in der
          Schülerbeförderung zu dokumentieren und gegenüber der MVB und der
          Landeshauptstadt Magdeburg zu belegen.
        </p>
      </Section>

      <Section title="5. Weitergabe und Speicherdauer">
        <p>
          Einzelne Meldungen gibt der Stadtelternrat Magdeburg nicht weiter.
          An die MVB und die Landeshauptstadt Magdeburg gehen ausschließlich
          Auswertungen, in denen Meldungen zusammengefasst sind, zum Beispiel
          nach Linie, Haltestelle, Schule und Zeitraum.
        </p>
        <p>
          Die Meldungen werden nach dem Ende des Schuljahres gelöscht, auf
          das sie sich beziehen, jeweils am 1. August. Meldungen für Tage vom
          1. Januar 2026 bis zum 31. Juli 2027 werden gemeinsam am 1. August
          2027 gelöscht. Die daraus gebildeten Auswertungen bleiben erhalten.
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
          Vercel bewahrt die Laufzeitprotokolle höchstens einen Tag auf.
        </p>
        <p>
          Rechtsgrundlage ist Art. 6 Abs. 1 lit. f DSGVO. Das berechtigte
          Interesse liegt im sicheren und zuverlässigen Betrieb des Angebots.
          Vercel ist nach dem EU-US Data Privacy Framework zertifiziert
          (Art. 45 DSGVO).
        </p>
      </Section>

      <Section title="7. Datenbank">
        <p>
          Die Meldungen liegen in einer Datenbank des Dienstes Neon, den die
          Databricks, Inc. (USA) betreibt. Die Datenbank ist über Vercel
          eingebunden. Standort der Datenbank ist Frankfurt am Main. In der
          Datenbank liegen nur die in Abschnitt 4 genannten Angaben und die
          Prüfwerte aus Abschnitt 8.
        </p>
        <p>
          Mit der Databricks, Inc. besteht ein Vertrag über die
          Auftragsverarbeitung.
          Rechtsgrundlage ist wie in Abschnitt 6 Art. 6 Abs. 1 lit. f DSGVO.
        </p>
      </Section>

      <Section title="8. Schutz vor Missbrauch">
        <p>
          Um massenhafte Falschmeldungen zu begrenzen, zählt das Formular, wie
          viele Meldungen von einem Anschluss kommen. Dafür wird aus Ihrer
          IP-Adresse und einem geheimen, täglich wechselnden Zusatz ein
          Prüfwert gebildet. Aus dem Prüfwert lässt sich die IP-Adresse nicht
          zurückrechnen. Er wird getrennt von den Meldungen gespeichert, hat
          keinen Bezug zu einer einzelnen Meldung und wird spätestens am
          übernächsten Tag gelöscht.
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
          Das Meldeformular setzt keine Cookies. Um zu sehen, wie oft das
          Formular aufgerufen wird, nutzt der Stadtelternrat Magdeburg Vercel
          Web Analytics. Beim Aufruf einer Seite werden dafür die aufgerufene
          Seite ohne angehängte Parameter, die verweisende Seite, Browser,
          Betriebssystem, Geräteart, das aus der IP-Adresse abgeleitete Land
          und der Zeitpunkt an Vercel übermittelt. Um Aufrufe desselben
          Besuchs zusammenzufassen, bildet Vercel aus den Angaben der Anfrage
          einen Prüfwert, der nach 24 Stunden verworfen wird. Die IP-Adresse
          selbst wird dafür nicht gespeichert. Ein Profil über mehrere Tage
          oder Websites hinweg entsteht nicht.
        </p>
        <p>
          Die Reichweitenmessung ist von den Meldungen getrennt: Was Sie im
          Formular auswählen, wird nicht übermittelt, und eine Meldung lässt
          sich keinem Aufruf zuordnen. Der Vorstandsbereich wird nicht
          gemessen.
        </p>
        <p>
          Rechtsgrundlage ist Art. 6 Abs. 1 lit. f DSGVO. Das berechtigte
          Interesse liegt darin, die Reichweite des Formulars zu kennen und
          es zu verbessern.
        </p>
        <p>
          Es gibt kein weiteres Tracking und keine eingebundenen Inhalte
          anderer Anbieter. Die Schrift wird mit dem Formular ausgeliefert und
          nicht von einem Drittanbieter geladen.
        </p>
      </Section>

      <Section title="10. „Meine Strecke merken“">
        <p>
          Nur wenn Sie „Meine Strecke auf diesem Gerät merken“ ankreuzen,
          legt das Formular Schule, Schulbereich, Schülerticket, Linie,
          Richtung sowie Einstiegs- und Zielhaltestelle im Speicher Ihres
          Browsers ab, getrennt für den Weg zur Schule und den Heimweg. Diese
          Angaben bleiben auf Ihrem Gerät und werden nicht gesondert
          übertragen. Mit „Gespeicherte Strecke löschen“ im Formular
          entfernen Sie die Einträge für beide Wege jederzeit.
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
          Einer Verarbeitung auf Grundlage von Art. 6 Abs. 1 lit. f DSGVO
          können Sie widersprechen (Art. 21 DSGVO). Sie können sich außerdem
          bei einer Aufsichtsbehörde beschweren. Zuständig ist der
          Landesbeauftragte für den Datenschutz Sachsen-Anhalt.
        </p>
        <p>
          Die Rechte auf Auskunft (Art. 15 DSGVO), Berichtigung (Art. 16
          DSGVO), Löschung (Art. 17 DSGVO), Einschränkung der Verarbeitung
          (Art. 18 DSGVO) und Datenübertragbarkeit (Art. 20 DSGVO) bestehen
          grundsätzlich. Weil der Stadtelternrat Magdeburg eine Meldung
          keiner Person zuordnen kann, kann er diese Rechte nur erfüllen, wenn
          Sie selbst Angaben machen, mit denen sich Ihre Meldung eindeutig
          bestimmen lässt (Art. 11 DSGVO).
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
