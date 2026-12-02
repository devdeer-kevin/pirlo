import type { Metadata } from "next";
import { ReportForm } from "@/components/report-form";

export const metadata: Metadata = {
  title: {
    absolute:
      "Störung bei Bus oder Straßenbahn melden | Stadtelternrat Magdeburg",
  },
  alternates: { canonical: "/" },
};

export default function Home() {
  return (
    <div className="space-y-6">
      {/*
        Überschrift und Einleitung kommen vom Server, damit Suchmaschinen und
        Link-Vorschauen sie ohne JavaScript sehen. Das Formular selbst
        entsteht erst im Browser.
      */}
      <div>
        {/*
          Die Überschrift soll auch am Handy in eine Zeile passen. Sie ist
          rund 12,5-mal so breit wie ihre Schriftgröße, deshalb schrumpft
          die Schrift auf schmalen Geräten mit der verfügbaren Breite.
        */}
        <h1 className="text-[min(1.875rem,calc((100vw-2rem)/12.6))] leading-tight">
          Störung auf dem Schulweg?
        </h1>
        <p className="mt-3">
          Melden Sie anonym, wenn Sie oder Ihr Kind wegen eines Ausfalls oder
          einer Störung bei Bus oder Straßenbahn der MVB nicht pünktlich zur
          Schule, nach Hause oder zum Hort gekommen sind. Bitte senden Sie
          eine Meldung pro betroffener Fahrt.
        </p>
      </div>
      <ReportForm />
    </div>
  );
}
