import { NextResponse, type NextRequest } from "next/server";

/** Nur unter dieser Adresse dürfen Suchmaschinen die Seite aufnehmen. */
const PUBLIC_HOST = "meldung.stadtelternrat-magdeburg.de";

/**
 * Test-Adressen (*.vercel.app, Previews, localhost) nicht indexieren: Jede
 * Antwort außerhalb der echten Domain bekommt `X-Robots-Tag: noindex`.
 * Bewusst als Header und nicht per robots.txt, denn ein Crawl-Verbot würde
 * verhindern, dass Suchmaschinen das noindex überhaupt sehen.
 */
export function proxy(request: NextRequest) {
  const response = NextResponse.next();
  const host = (request.headers.get("host") ?? "").split(":")[0].toLowerCase();
  if (host !== PUBLIC_HOST) {
    response.headers.set("X-Robots-Tag", "noindex, nofollow");
  }
  return response;
}

export const config = {
  // Alles außer den statischen Dateien von Next.js.
  matcher: ["/((?!_next/static|_next/image).*)"],
};
