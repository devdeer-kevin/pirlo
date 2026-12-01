import { berlinToday } from "@/lib/dates";
import { toIncidents } from "@/lib/stats";
import {
  currentUser,
  incidentsCsv,
  loadReports,
  parseFilters,
  reportsCsv,
} from "@/lib/vorstand";

/** CSV-Export: /vorstand/export/meldungen und /vorstand/export/vorfaelle. */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ kind: string }> },
) {
  if (!(await currentUser())) {
    return new Response("Nicht angemeldet", { status: 401 });
  }
  const { kind } = await params;
  if (kind !== "meldungen" && kind !== "vorfaelle") {
    return new Response("Nicht gefunden", { status: 404 });
  }
  const filters = parseFilters(new URL(request.url).searchParams);
  const rows = await loadReports(filters);
  const csv = kind === "meldungen" ? reportsCsv(rows) : incidentsCsv(toIncidents(rows));
  const suffix = filters.pflicht ? "-befoerderungspflicht" : "";
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${kind}${suffix}-${berlinToday()}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
