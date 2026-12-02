import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import Image from "next/image";
import Link from "next/link";
import logo from "@/assets/logo.svg";
import { gtfsVersion, transitSource } from "@/lib/data";
import { SITE_URL } from "@/lib/site";
import "./globals.css";

// Outfit, selbst gehostet (SIL Open Font License, siehe src/fonts/OFL.txt).
const outfit = localFont({
  variable: "--font-outfit",
  display: "swap",
  src: [
    { path: "../fonts/outfit-latin-300-normal.woff2", weight: "300" },
    { path: "../fonts/outfit-latin-400-normal.woff2", weight: "400" },
    { path: "../fonts/outfit-latin-700-normal.woff2", weight: "700" },
  ],
});

const SITE_NAME = "Meldeformular Schülerbeförderung";
const DESCRIPTION =
  "Bus oder Straßenbahn der MVB ausgefallen oder verspätet und Ihr Kind kam zu spät zur Schule oder nach Hause? Melden Sie es anonym beim Stadtelternrat Magdeburg. Ohne Anmeldung, in zwei Minuten.";

export const metadata: Metadata = {
  // Canonical- und Vorschau-Adressen zeigen auf die Produktionsadresse,
  // auch wenn die Seite unter einer anderen Adresse aufgerufen wird.
  metadataBase: new URL(SITE_URL),
  title: {
    default: `${SITE_NAME} | Stadtelternrat Magdeburg`,
    template: "%s | Stadtelternrat Magdeburg",
  },
  description: DESCRIPTION,
  applicationName: SITE_NAME,
  openGraph: {
    type: "website",
    locale: "de_DE",
    url: "/",
    siteName: "Stadtelternrat Magdeburg",
    title: "Störung auf dem Schulweg? Jetzt anonym melden",
    description: DESCRIPTION,
  },
  twitter: {
    card: "summary_large_image",
    title: "Störung auf dem Schulweg? Jetzt anonym melden",
    description: DESCRIPTION,
  },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: "#FFFFFF",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="de" className={`${outfit.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col font-sans">
        <header className="border-b border-lavender">
          <div className="page-width flex flex-wrap items-center justify-between gap-x-3 gap-y-2 py-4">
            <Link href="/" className="inline-block shrink-0 rounded-sm">
              <Image
                src={logo}
                alt="Stadtelternrat Magdeburg"
                priority
                className="h-9 w-auto sm:h-11"
              />
            </Link>
            <p className="ml-auto text-right text-[0.6875rem] leading-tight font-bold tracking-wider text-night-soft uppercase sm:text-xs">
              Meldeformular
              <br />
              Schülerbeförderung
            </p>
          </div>
        </header>

        <main className="flex-1">
          {children}
        </main>

        <footer className="mt-8 border-t border-lavender text-sm">
          <div className="page-width space-y-3 py-6">
            <nav aria-label="Rechtliches und Links">
              <ul className="flex flex-wrap gap-x-5 gap-y-2">
                <li>
                  <a
                    className="text-link"
                    href="https://stadtelternrat-magdeburg.de"
                    rel="noopener"
                  >
                    stadtelternrat-magdeburg.de
                  </a>
                </li>
                <li>
                  {/* Wie bei der Schulmesse-App: das Impressum der Hauptseite. */}
                  <a
                    className="text-link"
                    href="https://stadtelternrat-magdeburg.de/impressum/"
                    rel="noopener"
                  >
                    Impressum
                  </a>
                </li>
                <li>
                  <Link className="text-link" href="/datenschutz">
                    Datenschutz
                  </Link>
                </li>
              </ul>
            </nav>
            <p className="text-ink/75">
              Fahrplandaten:{" "}
              <a className="text-link" href={transitSource.url} rel="noopener">
                {transitSource.name}
              </a>
              , Lizenz{" "}
              <a
                className="text-link"
                href="https://creativecommons.org/licenses/by/4.0/deed.de"
                rel="noopener"
              >
                {transitSource.license}
              </a>
              , Stand {gtfsVersion.slice(-10).split("-").reverse().join(".")}.
              Die Daten wurden auf die Linien der MVB gefiltert und
              zusammengefasst.
            </p>
          </div>
        </footer>
      </body>
    </html>
  );
}
