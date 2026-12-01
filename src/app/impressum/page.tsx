import type { Metadata } from "next";

export const metadata: Metadata = { title: "Impressum" };

// Platzhalter. Der Text wird vom Vorstand geliefert und freigegeben.
export default function Impressum() {
  return (
    <article className="space-y-4">
      <h1 className="text-3xl leading-tight">Impressum</h1>
      <p className="hint-box">
        Platzhalter: Der Text wird vom Vorstand des Stadtelternrats Magdeburg
        geliefert und freigegeben.
      </p>
      <p>
        Stadtelternrat Magdeburg
        <br />
        [LÜCKE: Anschrift]
        <br />
        [LÜCKE: Vertretungsberechtigte Personen]
        <br />
        [LÜCKE: Kontakt]
      </p>
    </article>
  );
}
