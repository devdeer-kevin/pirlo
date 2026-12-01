import type { Metadata } from "next";
import { LoginForm } from "./login-form";

export const metadata: Metadata = {
  title: "Anmeldung Vorstand",
  robots: { index: false, follow: false },
};

export default function LoginPage() {
  return (
    <div className="mx-auto w-full max-w-md px-4 py-8">
      <h1 className="text-3xl leading-tight">Vorstandsbereich</h1>
      <p className="mt-3">
        Auswertung der Meldungen zur Schülerbeförderung. Der Zugang ist dem
        Vorstand des Stadtelternrats Magdeburg vorbehalten.
      </p>
      <LoginForm />
      <p className="field-hint mt-4">
        Nach der Anmeldung setzt die Seite ein technisch notwendiges Cookie
        für die Sitzung. Es gilt 8 Stunden und nur für diesen Bereich.
      </p>
    </div>
  );
}
