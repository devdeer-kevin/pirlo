import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import Image from "next/image";
import Link from "next/link";
import logo from "@/assets/logo.svg";
import { gtfsVersion, transitSource } from "@/lib/data";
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

export const metadata: Metadata = {
  title: {
    default: "Meldeformular Schülerbeförderung | Stadtelternrat Magdeburg",
    template: "%s | Stadtelternrat Magdeburg",
  },
  description:
    "Anonymes Meldeformular des Stadtelternrats Magdeburg für Ausfälle und Störungen bei Bus und Straßenbahn auf dem Schulweg.",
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
          <div className="mx-auto flex w-full max-w-xl items-center justify-between gap-4 px-4 py-4">
            <Link href="/" className="inline-block shrink-0 rounded-sm">
              <Image
                src={logo}
                alt="Stadtelternrat Magdeburg"
                priority
                className="h-11 w-auto"
              />
            </Link>
            <p className="hidden text-right text-xs leading-tight font-bold tracking-wider text-night-soft uppercase sm:block">
              Meldeformular
              <br />
              Schülerbeförderung
            </p>
          </div>
        </header>

        <main className="mx-auto w-full max-w-xl flex-1 px-4 py-8">
          {children}
        </main>

        <footer className="mt-8 border-t border-lavender text-sm">
          <div className="mx-auto w-full max-w-xl space-y-3 px-4 py-6">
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
                  <Link className="text-link" href="/impressum">
                    Impressum
                  </Link>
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
