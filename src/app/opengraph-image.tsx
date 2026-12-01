import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { PUBLIC_HOST } from "@/lib/site";

/** Vorschaubild, wenn der Link geteilt wird (1200 x 630). */
export const alt =
  "Störung auf dem Schulweg? Jetzt anonym melden. Meldeformular Schülerbeförderung des Stadtelternrats Magdeburg";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const NIGHT = "#1e1b4b";
const MINT = "#5dcaa5";
const YELLOW = "#ffc522";
const LAVENDER = "#e8e6f4";

// Schrift und Logo hängen nicht von der Anfrage ab, also einmal laden.
// Der Bildgenerator liest kein WOFF2, deshalb liegt Outfit dafür als WOFF vor.
const fontDir = join(process.cwd(), "src", "fonts");
const outfitRegular = await readFile(join(fontDir, "outfit-latin-400-normal.woff"));
const outfitBold = await readFile(join(fontDir, "outfit-latin-700-normal.woff"));
// Logo für dunklen Grund: Schrift und Nachtindigo-Bogen in Weiß.
const logo = (await readFile(join(process.cwd(), "src", "assets", "logo.svg"), "utf8"))
  .replace(/fill: #1e1b4b;/g, "fill: #ffffff;");
const logoSrc = `data:image/svg+xml;base64,${Buffer.from(logo).toString("base64")}`;

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px 72px",
          background: NIGHT,
          color: "#ffffff",
          fontFamily: "Outfit",
          position: "relative",
        }}
      >
        {/* Die drei Punkte aus dem Logo, groß angeschnitten am rechten Rand */}
        <div
          style={{
            position: "absolute",
            right: -90,
            top: -120,
            width: 380,
            height: 380,
            borderRadius: 380,
            background: MINT,
          }}
        />
        <div
          style={{
            position: "absolute",
            right: 150,
            top: 250,
            width: 150,
            height: 150,
            borderRadius: 150,
            background: YELLOW,
          }}
        />
        <div
          style={{
            position: "absolute",
            right: -60,
            bottom: -110,
            width: 300,
            height: 300,
            borderRadius: 300,
            border: `28px solid ${LAVENDER}`,
            opacity: 0.35,
          }}
        />

        <img src={logoSrc} alt="" width={378} height={80} />

        <div style={{ display: "flex", flexDirection: "column", maxWidth: 860 }}>
          <div
            style={{
              fontSize: 92,
              fontWeight: 700,
              lineHeight: 1.05,
              letterSpacing: -2,
            }}
          >
            Störung auf dem Schulweg?
          </div>
          <div
            style={{
              marginTop: 28,
              fontSize: 40,
              lineHeight: 1.3,
              color: LAVENDER,
            }}
          >
            Bus oder Straßenbahn ausgefallen oder verspätet? Jetzt anonym
            melden.
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", fontSize: 30 }}>
          <div
            style={{
              width: 64,
              height: 8,
              borderRadius: 8,
              background: MINT,
              marginRight: 24,
            }}
          />
          <div style={{ color: MINT, fontWeight: 700 }}>
            {PUBLIC_HOST}
          </div>
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: "Outfit", data: outfitRegular, weight: 400, style: "normal" },
        { name: "Outfit", data: outfitBold, weight: 700, style: "normal" },
      ],
    },
  );
}
