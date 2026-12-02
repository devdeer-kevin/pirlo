import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { lineLabel, lines, schools, stopName, transitStopIds } from "@/lib/data";
import { berlinToday } from "@/lib/dates";
import { PROBLEM_TYPES, TRIP_TYPES } from "@/lib/options";
import { retentionNotice } from "@/lib/retention";
import { countBy, germanDate, toIncidents, type GroupCount } from "@/lib/stats";
import {
  currentUser,
  filtersToQuery,
  loadReports,
  names,
  parseFilters,
} from "@/lib/vorstand";
import { logout } from "./actions";

export const metadata: Metadata = {
  title: "Auswertung Vorstand",
  robots: { index: false, follow: false },
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const INCIDENT_LIMIT = 100;

export default function VorstandPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <div data-wide className="page-width py-8">
      {/* Sitzung und Daten gibt es erst zur Anfrage, nicht beim Build. */}
      <Suspense fallback={<p className="field-hint">Die Auswertung wird geladen.</p>}>
        <Dashboard searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Dashboard({ searchParams }: { searchParams: SearchParams }) {
  const user = await currentUser();
  if (!user) redirect("/vorstand/login");

  const filters = parseFilters(await searchParams);
  const rows = await loadReports(filters);
  const incidents = toIncidents(rows);
  const children = incidents.reduce((total, i) => total + i.children, 0);
  const query = filtersToQuery(filters);
  // Derselbe Stichtag wie im Löschlauf (src/lib/retention.ts), berechnet auf
  // dem Server in Europe/Berlin.
  const retention = retentionNotice(berlinToday());
  const exportHref = (kind: string) =>
    `/vorstand/export/${kind}${query ? `?${query}` : ""}`;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl leading-tight">Auswertung der Meldungen</h1>
          <p className="field-hint">Angemeldet als {user}</p>
        </div>
        <form action={logout}>
          <button type="submit" className="text-link">
            Abmelden
          </button>
        </form>
      </div>

      <p
        className={
          retention.urgent
            ? "hint-box font-bold text-night"
            : "field-hint mt-0!"
        }
      >
        {retention.text}
      </p>

      <form method="get" className="card">
        <h2 className="card-title">Filter</h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Field label="Von" htmlFor="von">
            <input id="von" name="von" type="date" defaultValue={filters.von} className="text-input w-full" />
          </Field>
          <Field label="Bis" htmlFor="bis">
            <input id="bis" name="bis" type="date" defaultValue={filters.bis} className="text-input w-full" />
          </Field>
          <Field label="Weg" htmlFor="weg">
            <Select id="weg" value={filters.weg} options={TRIP_TYPES.map((t) => [t.value, t.label])} />
          </Field>
          <Field label="Linie" htmlFor="linie">
            <Select id="linie" value={filters.linie} options={lines.map((l) => [l.id, lineLabel(l)])} />
          </Field>
          <Field label="Schule" htmlFor="schule">
            <Select id="schule" value={filters.schule} options={schools.map((s) => [s.id, s.name])} />
          </Field>
          <Field label="Problemart" htmlFor="problem">
            <Select id="problem" value={filters.problem} options={PROBLEM_TYPES.map((p) => [p.value, p.label])} />
          </Field>
          <Field label="Problem-Haltestelle" htmlFor="haltestelle">
            <Select
              id="haltestelle"
              value={filters.haltestelle}
              options={transitStopIds
                .map((id): [string, string] => [id, stopName(id)])
                .sort((a, b) => a[1].localeCompare(b[1], "de"))}
            />
          </Field>
        </div>
        <label className="mt-5 flex cursor-pointer items-start gap-3">
          <input
            type="checkbox"
            name="pflicht"
            value="1"
            defaultChecked={filters.pflicht}
            className="mt-0.5 size-5 shrink-0 accent-night"
          />
          {/*
            TODO (rechtlich prüfen): Der Bezug auf § 71 SchulG LSA wurde mit
            der Erweiterung um den Heimweg nicht neu formuliert. Zu klären
            ist, ob die Beförderungspflicht für Heimweg und Hort gleich gilt.
          */}
          <span>
            Nur Beförderungspflicht
            <span className="field-hint block">
              Nur Meldungen mit kostenfreiem Schülerticket (§ 71 SchulG LSA).
              Gilt auch für beide Exporte.
            </span>
          </span>
        </label>
        <div className="mt-5 flex flex-wrap items-center gap-4">
          <button type="submit" className="btn-primary w-auto!">
            Filter anwenden
          </button>
          {query && (
            <a href="/vorstand" className="text-link">
              Filter zurücksetzen
            </a>
          )}
        </div>
      </form>

      <div className="grid gap-4 sm:grid-cols-3">
        <Tile value={incidents.length} label="Vorfälle" hint="Gleiche Linie, Richtung, Haltestelle, Tag und Abfahrt" />
        <Tile value={rows.length} label="Meldungen" hint="Zahl der betroffenen Familien" />
        <Tile value={children} label="Betroffene Kinder" hint="Mindestens, „3 oder mehr“ zählt als 3" />
      </div>

      <div className="card">
        <h2 className="card-title">Export</h2>
        <p className="mt-4">
          CSV für Excel, mit den oben gewählten Filtern
          {filters.pflicht ? " (nur Beförderungspflicht)" : ""}.
        </p>
        <div className="mt-4 flex flex-wrap gap-x-6 gap-y-3">
          <a href={exportHref("vorfaelle")} className="text-link" download>
            Vorfälle als CSV ({incidents.length})
          </a>
          <a href={exportHref("meldungen")} className="text-link" download>
            Alle Meldungen als CSV ({rows.length})
          </a>
        </div>
        <p className="field-hint mt-3!">
          Alle Meldungen als CSV: Nur für den internen Gebrauch. An MVB und
          Stadt gehen ausschließlich Auswertungen.
        </p>
      </div>

      {rows.length === 0 ? (
        <p className="hint-box">Zu dieser Auswahl gibt es keine Meldungen.</p>
      ) : (
        <>
          <div className="grid gap-6 lg:grid-cols-2">
            <CountTable title="Nach Linie" head="Linie" counts={countBy(rows, (r) => r.lineId)} name={names.line} />
            <CountTable title="Nach Problemart" head="Problem" counts={countBy(rows, (r) => r.problemType)} name={names.problem} />
            <CountTable title="Nach Problem-Haltestelle" head="Haltestelle" counts={countBy(rows, (r) => r.incidentStopId)} name={names.stop} />
            <CountTable title="Nach Schule" head="Schule" counts={countBy(rows, (r) => r.schoolId)} name={names.school} />
            <CountTable title="Nach Schülerticket" head="Ticket" counts={countBy(rows, (r) => r.ticketType)} name={names.ticket} />
            <CountTable title="Nach Tag" head="Datum" counts={countBy(rows, (r) => r.reportDate).sort((a, b) => b.id.localeCompare(a.id))} name={germanDate} />
          </div>

          <section className="card" aria-labelledby="vorfaelle">
            <h2 id="vorfaelle" className="card-title">
              Vorfälle
            </h2>
            {incidents.length > INCIDENT_LIMIT && (
              <p className="field-hint mt-4">
                Angezeigt werden die neuesten {INCIDENT_LIMIT} von {incidents.length} Vorfällen. Der Export enthält alle.
              </p>
            )}
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[44rem] text-left text-[0.9375rem]">
                <thead>
                  <tr className="border-b-2 border-lavender text-night">
                    <Th>Datum</Th>
                    <Th>Abfahrt</Th>
                    <Th>Linie</Th>
                    <Th>Richtung</Th>
                    <Th>Haltestelle</Th>
                    <Th right>Meldungen</Th>
                    <Th right>Kinder</Th>
                    <Th>Problemarten</Th>
                  </tr>
                </thead>
                <tbody>
                  {incidents.slice(0, INCIDENT_LIMIT).map((i) => (
                    <tr key={i.key} className="border-b border-lavender align-top">
                      <Td>{germanDate(i.reportDate)}</Td>
                      <Td>{i.scheduledTime}</Td>
                      <Td>{names.line(i.lineId)}</Td>
                      <Td>{names.direction(i.lineId, i.directionId)}</Td>
                      <Td>{names.stop(i.incidentStopId)}</Td>
                      <Td right>{i.reports}</Td>
                      <Td right>{i.children}</Td>
                      <Td>{i.problemTypes.map(names.problem).join(", ")}</Td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
}

function Field({ label, htmlFor, children }: { label: string; htmlFor: string; children: React.ReactNode }) {
  return (
    <div>
      <label htmlFor={htmlFor} className="field-label mb-2 text-[0.9375rem]!">
        {label}
      </label>
      {children}
    </div>
  );
}

function Select({ id, value, options }: { id: string; value?: string; options: [string, string][] }) {
  return (
    <select id={id} name={id} defaultValue={value ?? ""} className="text-input w-full">
      <option value="">Alle</option>
      {options.map(([optionValue, label]) => (
        <option key={optionValue} value={optionValue}>
          {label}
        </option>
      ))}
    </select>
  );
}

function Tile({ value, label, hint }: { value: number; label: string; hint: string }) {
  return (
    <div className="card">
      <p className="text-4xl leading-none font-bold text-night">{value.toLocaleString("de-DE")}</p>
      <p className="mt-2 font-bold text-night">{label}</p>
      <p className="field-hint">{hint}</p>
    </div>
  );
}

function CountTable({
  title,
  head,
  counts,
  name,
}: {
  title: string;
  head: string;
  counts: GroupCount[];
  name: (id: string) => string;
}) {
  return (
    <section className="card">
      <h2 className="card-title">{title}</h2>
      <div className="mt-4 max-h-80 overflow-y-auto">
        <table className="w-full text-left text-[0.9375rem]">
          <thead className="sticky top-0 bg-white">
            <tr className="border-b-2 border-lavender text-night">
              <Th>{head}</Th>
              <Th right>Vorfälle</Th>
              <Th right>Meldungen</Th>
            </tr>
          </thead>
          <tbody>
            {counts.map((c) => (
              <tr key={c.id} className="border-b border-lavender">
                <Td>{name(c.id)}</Td>
                <Td right>{c.incidents}</Td>
                <Td right>{c.reports}</Td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function Th({ children, right }: { children: React.ReactNode; right?: boolean }) {
  return (
    <th scope="col" className={`px-2 py-2 font-bold ${right ? "text-right" : ""}`}>
      {children}
    </th>
  );
}

function Td({ children, right }: { children: React.ReactNode; right?: boolean }) {
  return <td className={`px-2 py-2 ${right ? "text-right tabular-nums" : ""}`}>{children}</td>;
}
