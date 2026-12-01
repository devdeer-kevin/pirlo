import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

/**
 * Gilt für die echte Domain. Test-Adressen senden zusätzlich
 * `X-Robots-Tag: noindex` (siehe src/proxy.ts).
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/vorstand", "/api/"] },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
