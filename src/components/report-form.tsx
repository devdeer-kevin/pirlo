"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import {
  getDepartures,
  getFormToken,
  submitReport,
  type SubmitResult,
} from "@/app/actions";
import { ChoiceGroup } from "@/components/choice-group";
import { PickerInput } from "@/components/picker-input";
import { earliestReportDate } from "@/lib/retention";
import { SearchableSelect } from "@/components/searchable-select";
import {
  getDirection,
  getLine,
  getSchool,
  lineLabel,
  lines,
  schools,
  stopName,
} from "@/lib/data";
import {
  berlinToday,
  formatShort,
  formatWithYear,
  isIsoDate,
  isWeekday,
  lastSchoolDay,
  lastSchoolDayLabel,
} from "@/lib/dates";
import {
  CHILDREN_COUNTS,
  INFO_SOURCES,
  PROBLEM_TYPES,
  ARRIVAL_DELAYS,
  SCHOOL_LEVELS,
  TICKET_TYPES,
  TRIP_TYPES,
  type TripType,
  VEHICLE_DELAYS,
} from "@/lib/options";
import {
  clearAllSavedRoutes,
  clearSavedRoute,
  loadSavedRoutes,
  saveRoute,
  type SavedRoute,
} from "@/lib/saved-route";
import {
  createReportSchema,
  type ReportDraft,
  type ReportField,
} from "@/lib/schema";

/** Fehlermeldungen je Feld, in der Reihenfolge des Formulars. */
const FIELD_ERRORS: Record<ReportField, string> = {
  reportDate: "Bitte wählen Sie den Tag aus.",
  tripType: "Bitte wählen Sie den Weg aus.",
  schoolId: "Bitte wählen Sie die Schule aus.",
  schoolLevel: "Bitte wählen Sie den Schulbereich aus.",
  ticketType: "Bitte wählen Sie das Schülerticket aus.",
  childrenCount: "Bitte geben Sie an, wie viele Kinder betroffen waren.",
  lineId: "Bitte wählen Sie die Linie aus.",
  directionId: "Bitte wählen Sie die Richtung aus.",
  fromStopId: "Bitte wählen Sie die Einstiegshaltestelle aus.",
  toStopId: "Bitte wählen Sie die Zielhaltestelle aus.",
  incidentStopId:
    "Bitte wählen Sie die Haltestelle aus, an der das Problem auftrat.",
  scheduledTime: "Bitte geben Sie die planmäßige Abfahrt als Uhrzeit an.",
  problemType: "Bitte wählen Sie aus, was passiert ist.",
  vehicleDelay: "Bitte wählen Sie aus, wie stark das Fahrzeug verspätet war.",
  arrivalDelay: "Bitte geben Sie an, wie viel später die Ankunft war.",
  infoSource: "Bitte prüfen Sie die Angabe zur Information.",
  privacyAcknowledged:
    "Bitte bestätigen Sie, dass Sie die Datenschutzerklärung zur Kenntnis genommen haben.",
};

/** Ab dieser Uhrzeit gehören die Abfahrtsvorschläge zum Heimweg. */
const HOME_DEPARTURES_FROM = "11:00";

/** So viele Abfahrten erscheinen zur eingegebenen Uhrzeit als Vorschlag. */
const NEARBY_DEPARTURES = 4;

/**
 * Die Abfahrten um eine eingegebene Uhrzeit: je zwei davor und danach, eine
 * passende Abfahrt eingeschlossen. Ohne Uhrzeit keine.
 */
function nearbyDepartures(times: string[], time: string | null): string[] {
  if (!time) return [];
  // "HH:MM" lässt sich lexikografisch vergleichen.
  const next = times.findIndex((t) => t >= time);
  const index = next === -1 ? times.length : next;
  const start = Math.max(
    0,
    Math.min(index - NEARBY_DEPARTURES / 2, times.length - NEARBY_DEPARTURES),
  );
  // Trifft die Uhrzeit eine Abfahrt genau, steht sie in der Mitte.
  const exact = times[index] === time ? 1 : 0;
  return times.slice(start, start + NEARBY_DEPARTURES + exact);
}

const FIELD_ORDER = Object.keys(FIELD_ERRORS) as ReportField[];

/** Meldungen des Servers, wenn das Speichern nicht geklappt hat. */
const SUBMIT_ERRORS: Record<Exclude<SubmitResult, { ok: true }>["error"], string> = {
  rate_limited:
    "Von Ihrem Anschluss kamen in kurzer Zeit sehr viele Meldungen. Bitte versuchen Sie es später noch einmal.",
  expired:
    "Das Formular war zu lange geöffnet. Bitte senden Sie die Meldung noch einmal ab.",
  invalid:
    "Die Angaben konnten nicht geprüft werden. Bitte laden Sie die Seite neu und versuchen Sie es noch einmal.",
  server:
    "Die Meldung konnte gerade nicht gespeichert werden. Bitte versuchen Sie es in einigen Minuten noch einmal.",
};

type DateMode = "today" | "last" | "other";
type Errors = Partial<Record<ReportField, string>>;

/** Die Felder, die "Meine Strecke merken" vorbelegt, oder leer. */
function routeFields(saved: SavedRoute | null) {
  return {
    schoolId: saved?.schoolId ?? null,
    schoolLevel: saved?.schoolLevel ?? null,
    ticketType: saved?.ticketType ?? null,
    lineId: saved?.lineId ?? null,
    directionId: saved?.directionId ?? null,
    fromStopId: saved?.fromStopId ?? null,
    toStopId: saved?.toStopId ?? null,
    // Vorbelegt mit der Einstiegshaltestelle.
    incidentStopId: saved?.fromStopId ?? null,
  } satisfies Partial<ReportDraft>;
}

function emptyDraft(): ReportDraft {
  return {
    reportDate: null,
    // Der Weg hat keine Vorbelegung. Erst mit seiner Wahl wird die dazu
    // gespeicherte Strecke eingesetzt.
    tripType: null,
    ...routeFields(null),
    childrenCount: "1",
    scheduledTime: null,
    problemType: null,
    vehicleDelay: null,
    arrivalDelay: null,
    infoSource: null,
    privacyAcknowledged: false,
  };
}

const noopSubscribe = () => () => {};

/**
 * Das Formular braucht das heutige Datum in Berlin und den localStorage.
 * Beides gibt es erst im Browser, deshalb wird es nur dort gerendert.
 */
export function ReportForm() {
  const isClient = useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );
  const [submitted, setSubmitted] = useState(false);
  // Neuer Schlüssel = frisches Formular für eine weitere Meldung.
  const [formKey, setFormKey] = useState(0);

  if (!isClient) {
    return (
      <>
        <p className="field-hint" aria-live="polite">
          Das Formular wird geladen.
        </p>
        <noscript>
          <p className="hint-box mt-4">
            Für das Meldeformular muss JavaScript im Browser aktiviert sein.
          </p>
        </noscript>
      </>
    );
  }

  if (submitted) {
    return (
      <Confirmation
        onAgain={() => {
          setFormKey((k) => k + 1);
          setSubmitted(false);
        }}
      />
    );
  }

  return <Form key={formKey} onSubmitted={() => setSubmitted(true)} />;
}

function Confirmation({ onAgain }: { onAgain: () => void }) {
  return (
    <section
      aria-labelledby="danke"
      className="card"
    >
      <div className="mb-4 h-1 w-10 rounded-full bg-mint" aria-hidden="true" />
      <h2
        id="danke"
        tabIndex={-1}
        ref={(el) => el?.focus()}
        className="text-2xl leading-tight outline-none"
      >
        Vielen Dank für Ihre Meldung
      </h2>
      <p className="mt-3">
        Der Stadtelternrat Magdeburg wertet alle Meldungen aus. An die MVB und
        die Landeshauptstadt Magdeburg gehen ausschließlich Auswertungen,
        keine einzelnen Meldungen.
      </p>
      <p className="mt-3 text-ink/75">
        War auch eine weitere Fahrt betroffen, zum Beispiel ein Anschluss
        oder der Rückweg? Dann senden Sie bitte für jede Fahrt eine eigene
        Meldung.
      </p>
      <button
        type="button"
        onClick={onAgain}
        className="btn-primary mt-6"
      >
        Weitere Meldung
      </button>
    </section>
  );
}

function Form({ onSubmitted }: { onSubmitted: () => void }) {
  const [today] = useState(() => berlinToday());
  const [savedRoutes, setSavedRoutes] = useState(() => loadSavedRoutes());
  const hasSavedRoute = Object.values(savedRoutes).some(Boolean);
  const [draft, setDraft] = useState(emptyDraft);
  const [dateMode, setDateMode] = useState<DateMode | null>(null);
  // Solange die Problem-Haltestelle nicht eigens gewählt wurde, folgt sie
  // der Einstiegshaltestelle.
  const [incidentTouched, setIncidentTouched] = useState(false);
  const [remember, setRemember] = useState(hasSavedRoute);
  const [errors, setErrors] = useState<Errors>({});
  const summaryRef = useRef<HTMLDivElement>(null);

  const todayIsSchoolDay = isWeekday(today);
  const lastDay = lastSchoolDay(today);
  // Frühester zulässiger Tag: der 1. August des laufenden Schuljahres, bis
  // zum ersten Löschlauf im August 2027 der 1. Januar 2026.
  const earliestDay = earliestReportDate(today);
  // Anfang August liegt der letzte Werktag noch im abgelaufenen Schuljahr.
  const lastDayAllowed = lastDay >= earliestDay;
  // Sofortiger Hinweis, wenn im Datumswähler ein unzulässiger Tag steht.
  // Der native Wähler kann Wochenenden nicht sperren.
  const otherDateProblem =
    dateMode !== "other" || !draft.reportDate || !isIsoDate(draft.reportDate)
      ? undefined
      : draft.reportDate > today
        ? "Der Tag liegt in der Zukunft."
        : draft.reportDate < earliestDay
          ? `Der Tag liegt zu weit zurück. Frühester möglicher Tag ist ${formatWithYear(earliestDay)}.`
          : !isWeekday(draft.reportDate)
            ? "Das ist ein Samstag oder Sonntag. Bitte wählen Sie einen Tag von Montag bis Freitag."
            : undefined;
  const otherDateError = otherDateProblem ?? errors.reportDate;

  const school = getSchool(draft.schoolId);
  const line = getLine(draft.lineId);
  const direction = getDirection(draft.lineId, draft.directionId);
  const stopIds = direction?.stopIds ?? [];
  const fromIndex = draft.fromStopId ? stopIds.indexOf(draft.fromStopId) : -1;
  const stopOption = (id: string) => ({ value: id, label: stopName(id) });

  // Vorschläge für die Soll-Abfahrt an der Problem-Haltestelle.
  const departureKey =
    draft.directionId && draft.incidentStopId
      ? `${draft.directionId}|${draft.incidentStopId}`
      : null;
  const [loadedDepartures, setLoadedDepartures] = useState<{
    key: string;
    times: string[];
  } | null>(null);
  useEffect(() => {
    if (!departureKey) return;
    let cancelled = false;
    const [directionId, stopId] = departureKey.split("|");
    getDepartures(directionId, stopId)
      .then((times) => {
        if (!cancelled) setLoadedDepartures({ key: departureKey, times });
      })
      .catch(() => {
        // Ohne Vorschläge bleibt die freie Eingabe der Uhrzeit.
      });
    return () => {
      cancelled = true;
    };
  }, [departureKey]);
  // Zur Schule die Abfahrten am Vormittag, für den Heimweg die ab 11 Uhr.
  // Ohne gewählten Weg gibt es noch keine Liste.
  const departureTimes =
    draft.tripType && loadedDepartures && loadedDepartures.key === departureKey
      ? loadedDepartures.times.filter(
          (time) =>
            (time < HOME_DEPARTURES_FROM) === (draft.tripType === "to_school"),
        )
      : [];
  const [showAllDepartures, setShowAllDepartures] = useState(false);
  // Die Uhrzeit wird frei eingegeben. Die Abfahrten aus dem Fahrplan sind
  // eine Hilfe: Zur eingegebenen Zeit erscheinen die nächstgelegenen zum
  // Antippen, auf Wunsch alle. So wählen möglichst alle dieselbe Fahrt.
  const departureChips = showAllDepartures
    ? departureTimes
    : nearbyDepartures(departureTimes, draft.scheduledTime);

  function update(patch: Partial<ReportDraft>) {
    setDraft((d) => ({ ...d, ...patch }));
    // Fehlermeldungen der gerade geänderten Felder ausblenden.
    setErrors((e) => {
      const next = { ...e };
      for (const key of Object.keys(patch) as ReportField[]) delete next[key];
      return next;
    });
  }

  function chooseDateMode(mode: DateMode) {
    setDateMode(mode);
    update({
      reportDate: mode === "today" ? today : mode === "last" ? lastDay : null,
    });
  }

  function chooseTrip(trip: TripType) {
    if (trip === draft.tripType) return;
    // Beim Wechsel des Wegs passt die gewählte Abfahrt nicht mehr.
    const resetTime = draft.tripType !== null ? { scheduledTime: null } : {};
    if (draft.tripType !== null) setShowAllDepartures(false);
    const saved = savedRoutes[trip];
    if (saved) {
      // Die für diesen Weg gespeicherte Strecke einsetzen.
      setIncidentTouched(false);
      update({ tripType: trip, ...routeFields(saved), ...resetTime });
    } else if (draft.tripType !== null) {
      // Wechsel auf einen Weg ohne gespeicherte Strecke: Felder leeren,
      // damit nichts vom anderen Weg übernommen wird.
      setIncidentTouched(false);
      update({ tripType: trip, ...routeFields(null), ...resetTime });
    } else {
      update({ tripType: trip });
    }
  }

  function chooseSchool(id: string) {
    const level = getSchool(id)?.level;
    update({
      schoolId: id,
      // Nur bei Schulen mit beiden Bereichen wird nachgefragt.
      schoolLevel: level === "primary" || level === "secondary" ? level : null,
    });
  }

  function chooseLine(id: string) {
    if (id === draft.lineId) return;
    setIncidentTouched(false);
    update({
      lineId: id,
      directionId: null,
      fromStopId: null,
      toStopId: null,
      incidentStopId: null,
    });
  }

  function chooseDirection(id: string) {
    if (id === draft.directionId) return;
    setIncidentTouched(false);
    update({
      directionId: id,
      fromStopId: null,
      toStopId: null,
      incidentStopId: null,
    });
  }

  function chooseFromStop(id: string) {
    const newFrom = stopIds.indexOf(id);
    const to = draft.toStopId ? stopIds.indexOf(draft.toStopId) : -1;
    update({
      fromStopId: id,
      // Das Ziel muss in Fahrtrichtung hinter dem Einstieg liegen.
      toStopId: to > newFrom ? draft.toStopId : null,
      incidentStopId: incidentTouched ? draft.incidentStopId : id,
    });
  }

  function forgetRoute() {
    clearAllSavedRoutes();
    setSavedRoutes({ to_school: null, from_school: null });
    setRemember(false);
  }

  // Signierter Zeitstempel für die Mindestausfüllzeit, vom Server geholt.
  const tokenRef = useRef<string | null>(null);
  const [honeypot, setHoneypot] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const submitErrorRef = useRef<HTMLParagraphElement>(null);

  function refreshToken() {
    return getFormToken()
      .then((token) => {
        tokenRef.current = token;
      })
      .catch(() => {
        tokenRef.current = null;
      });
  }

  useEffect(() => {
    void refreshToken();
  }, []);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (submitting) return;
    setSubmitError(null);
    // Datum zum Zeitpunkt des Absendens prüfen, nicht des Seitenaufrufs.
    const result = createReportSchema(berlinToday()).safeParse(draft);

    if (!result.success) {
      const next: Errors = {};
      for (const issue of result.error.issues) {
        const field = issue.path[0] as ReportField;
        if (field in FIELD_ERRORS) next[field] = FIELD_ERRORS[field];
      }
      // Feldübergreifende Regeln prüft zod erst, wenn alle Einzelfelder
      // stimmen. Diese Lücke soll trotzdem gleich mit angezeigt werden.
      if (draft.problemType === "delayed" && draft.vehicleDelay === null) {
        next.vehicleDelay = FIELD_ERRORS.vehicleDelay;
      }
      setErrors(next);
      // Erst nach dem Rendern ist die Zusammenfassung im DOM.
      requestAnimationFrame(() => summaryRef.current?.focus());
      return;
    }

    const report = result.data;
    setSubmitting(true);
    let response: SubmitResult;
    try {
      response = await submitReport({
        report,
        token: tokenRef.current,
        website: honeypot,
      });
    } catch {
      // Zum Beispiel keine Verbindung.
      response = { ok: false, error: "server" };
    }
    if (!response.ok) {
      // Nach Ablauf gleich einen frischen Zeitstempel holen.
      if (response.error === "expired") await refreshToken();
      setSubmitting(false);
      setSubmitError(SUBMIT_ERRORS[response.error]);
      requestAnimationFrame(() => submitErrorRef.current?.focus());
      return;
    }

    if (remember) {
      saveRoute(report.tripType, {
        schoolId: report.schoolId,
        schoolLevel: report.schoolLevel,
        ticketType: report.ticketType,
        lineId: report.lineId,
        directionId: report.directionId,
        fromStopId: report.fromStopId,
        toStopId: report.toStopId,
      });
    } else {
      clearSavedRoute(report.tripType);
    }

    onSubmitted();
  }

  const errorFields = FIELD_ORDER.filter((f) => errors[f]);

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6">
      <div className="empty:hidden">
        {hasSavedRoute && (
          <p className="hint-box hint-box-mint">
            {draft.tripType === null
              ? "Auf diesem Gerät ist eine Strecke gespeichert. Sie wird vorbelegt, sobald Sie den Weg wählen."
              : savedRoutes[draft.tripType]
                ? "Ihre gespeicherte Strecke für diesen Weg ist vorbelegt."
                : "Für diesen Weg ist keine Strecke gespeichert."}{" "}
            <button
              type="button"
              onClick={forgetRoute}
              className="text-link"
            >
              Gespeicherte Strecke löschen
            </button>
          </p>
        )}
      </div>

      {errorFields.length > 0 && (
        <div
          ref={summaryRef}
          tabIndex={-1}
          role="alert"
          className="rounded-r-xl border-l-4 border-danger bg-danger/5 px-4 py-3"
        >
          <p className="font-bold text-danger">
            Bitte ergänzen Sie die folgenden Angaben:
          </p>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-[0.9375rem]">
            {errorFields.map((field) => (
              <li key={field}>
                <a
                  href={`#field-${field}`}
                  className="text-link"
                >
                  {errors[field]}
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}

      <section className="card" aria-labelledby="card-tag">
        <h2 id="card-tag" className="card-title">Tag, Weg und Schule</h2>
        <div className="mt-6 space-y-7">
      {/* 1 Datum */}
      <div>
        <ChoiceGroup<DateMode>
          name="reportDate"
          legend="An welchem Tag?"
          layout="tiles"
          options={[
            ...(todayIsSchoolDay
              ? [{ value: "today", label: "Heute", hint: formatShort(today) } as const]
              : []),
            ...(lastDayAllowed
              ? [
                  {
                    value: "last",
                    label: lastSchoolDayLabel(today),
                    hint: formatShort(lastDay),
                  } as const,
                ]
              : []),
            { value: "other", label: "Anderer Tag", hint: "Datum wählen" },
          ]}
          value={dateMode}
          onChange={chooseDateMode}
          error={dateMode === "other" ? undefined : errors.reportDate}
        />
        {dateMode === "other" && (
          <div className="sub-block">
            <label htmlFor="reportDateOther" className="field-label">
              Welcher Tag?
            </label>
            <p id="reportDateOther-hint" className="field-hint">
              Montag bis Freitag, frühestens {formatWithYear(earliestDay)}.
            </p>
            <PickerInput
              id="reportDateOther"
              type="date"
              placeholder="Datum auswählen"
              min={earliestDay}
              max={today}
              value={draft.reportDate ?? ""}
              onChange={(e) => update({ reportDate: e.target.value || null })}
              aria-describedby={`reportDateOther-hint${otherDateError ? " reportDateOther-error" : ""}`}
              aria-invalid={otherDateError ? true : undefined}
              className="mt-3 w-56 max-w-full"
            />
            {draft.reportDate && !otherDateProblem && (
              <p className="field-hint mt-2!" aria-live="polite">
                Gewählt: {formatWithYear(draft.reportDate)}
              </p>
            )}
            {otherDateError && (
              <p
                id="reportDateOther-error"
                role={otherDateProblem ? "alert" : undefined}
                className="field-error"
              >
                {otherDateError}
              </p>
            )}
          </div>
        )}
      </div>

      {/* 2 Weg */}
      <ChoiceGroup
        name="tripType"
        legend="Welcher Weg?"
        options={TRIP_TYPES}
        value={draft.tripType}
        onChange={chooseTrip}
        error={errors.tripType}
      />

      {/* 3 Schule, 4 Schulbereich */}
      <div>
        <SearchableSelect
          name="schoolId"
          label="Welche Schule?"
          placeholder="Schule auswählen"
          options={schools.map((s) => ({ value: s.id, label: s.name }))}
          value={draft.schoolId}
          onChange={chooseSchool}
          error={errors.schoolId}
        />
        {school?.level === "both" && (
          <div className="sub-block">
            <ChoiceGroup
              name="schoolLevel"
              legend="Welcher Schulbereich?"
              options={SCHOOL_LEVELS}
              value={draft.schoolLevel}
              onChange={(v) => update({ schoolLevel: v })}
              error={errors.schoolLevel}
            />
          </div>
        )}
      </div>

      {/* 4 Schülerticket */}
      <ChoiceGroup
        name="ticketType"
        legend="Welches Schülerticket hat Ihr Kind?"
        hint="Das kostenfreie Schülerticket erhalten Kinder mit Anspruch auf Schülerbeförderung."
        options={TICKET_TYPES}
        value={draft.ticketType}
        onChange={(v) => update({ ticketType: v })}
        error={errors.ticketType}
        layout="stack"
      />

      {/* 5 Betroffene Kinder */}
      <ChoiceGroup
        name="childrenCount"
        legend="Wie viele Ihrer Kinder waren betroffen?"
        options={CHILDREN_COUNTS}
        value={draft.childrenCount}
        onChange={(v) => update({ childrenCount: v })}
        error={errors.childrenCount}
      />

        </div>
      </section>

      <section className="card" aria-labelledby="card-fahrt">
        <h2 id="card-fahrt" className="card-title">Fahrt</h2>
        <div className="mt-6 space-y-7">
      {/* 6 Linie, 7 Richtung */}
      <div>
        <SearchableSelect
          name="lineId"
          label="Welche Linie?"
          placeholder="Linie auswählen"
          options={lines.map((l) => ({ value: l.id, label: lineLabel(l) }))}
          value={draft.lineId}
          onChange={chooseLine}
          error={errors.lineId}
        />
        {line && (
          <div className="sub-block">
            <ChoiceGroup
              name="directionId"
              legend="In welche Richtung?"
              options={line.directions.map((d) => ({
                value: d.id,
                label: `Richtung ${d.headsign}`,
              }))}
              value={draft.directionId}
              onChange={chooseDirection}
              error={errors.directionId}
              layout="stack"
            />
          </div>
        )}
        {!line && errors.directionId && (
          <p id="field-directionId" className="field-error">
            {errors.directionId}
          </p>
        )}
      </div>

      {/* 8 Einstieg, 9 Ziel, 10 Problem-Haltestelle */}
      <SearchableSelect
        name="fromStopId"
        label="Einstiegshaltestelle"
        placeholder="Haltestelle auswählen"
        options={stopIds.slice(0, -1).map(stopOption)}
        value={draft.fromStopId}
        onChange={chooseFromStop}
        error={errors.fromStopId}
        disabledHint={direction ? undefined : "Bitte zuerst Linie und Richtung wählen"}
      />

      <SearchableSelect
        name="toStopId"
        label="Zielhaltestelle"
        placeholder="Haltestelle auswählen"
        options={fromIndex === -1 ? [] : stopIds.slice(fromIndex + 1).map(stopOption)}
        value={draft.toStopId}
        onChange={(id) => update({ toStopId: id })}
        error={errors.toStopId}
        disabledHint={
          fromIndex === -1 ? "Bitte zuerst die Einstiegshaltestelle wählen" : undefined
        }
      />

      <SearchableSelect
        name="incidentStopId"
        label="An welcher Haltestelle trat das Problem auf?"
        hint="Vorbelegt mit der Einstiegshaltestelle."
        placeholder="Haltestelle auswählen"
        options={stopIds.map(stopOption)}
        value={draft.incidentStopId}
        onChange={(id) => {
          setIncidentTouched(true);
          update({ incidentStopId: id });
        }}
        error={errors.incidentStopId}
        disabledHint={direction ? undefined : "Bitte zuerst Linie und Richtung wählen"}
      />

      {/* 11 Planmäßige Abfahrt */}
      <div id="field-scheduledTime" className="scroll-mt-4">
        <label htmlFor="scheduledTime" className="field-label">
          Planmäßige Abfahrt
        </label>
        <p id="scheduledTime-hint" className="field-hint">
          Uhrzeit laut Fahrplan an der Haltestelle, an der das Problem
          auftrat.
        </p>
        <PickerInput
          id="scheduledTime"
          type="time"
          placeholder="Uhrzeit eingeben"
          value={draft.scheduledTime ?? ""}
          onChange={(e) => update({ scheduledTime: e.target.value || null })}
          aria-describedby={`scheduledTime-hint${errors.scheduledTime ? " scheduledTime-error" : ""}`}
          aria-invalid={errors.scheduledTime ? true : undefined}
          className="mt-3 w-48"
        />
        {errors.scheduledTime && (
          <p id="scheduledTime-error" className="field-error">
            {errors.scheduledTime}
          </p>
        )}
        {departureTimes.length > 0 && (
          <div className="mt-4">
            {departureChips.length > 0 && (
              <>
                <p id="departures-hint" className="field-hint">
                  {showAllDepartures
                    ? "Abfahrten laut Fahrplan (Montag bis Freitag). Zum Übernehmen antippen."
                    : "Abfahrten laut Fahrplan um diese Zeit. Zum Übernehmen antippen."}
                </p>
                <div
                  role="group"
                  aria-labelledby="departures-hint"
                  className="mt-2 flex flex-wrap gap-2"
                >
                  {departureChips.map((time) => {
                    const chosen = time === draft.scheduledTime;
                    return (
                      <button
                        key={time}
                        type="button"
                        aria-pressed={chosen}
                        onClick={() => update({ scheduledTime: time })}
                        className={`inline-flex min-h-11 items-center justify-center rounded-full border-[1.5px] px-4 py-2 tabular-nums transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-night ${
                          chosen
                            ? "border-night bg-night text-white"
                            : "border-line bg-white text-night hover:border-night hover:bg-lavender/60"
                        }`}
                      >
                        {time}
                      </button>
                    );
                  })}
                </div>
              </>
            )}
            <button
              type="button"
              onClick={() => setShowAllDepartures((v) => !v)}
              aria-expanded={showAllDepartures}
              className="text-link mt-3 text-sm"
            >
              {showAllDepartures
                ? "Weniger Abfahrten anzeigen"
                : "Alle Abfahrten laut Fahrplan anzeigen"}
            </button>
          </div>
        )}
      </div>

      {/* 12 Problemart, 13 Verspätung des Fahrzeugs */}
      <div>
        <ChoiceGroup
          name="problemType"
          legend="Was ist passiert?"
          options={PROBLEM_TYPES}
          value={draft.problemType}
          onChange={(v) =>
            update({
              problemType: v,
              vehicleDelay: v === "delayed" ? draft.vehicleDelay : null,
            })
          }
          error={errors.problemType}
          layout="stack"
        />
        {draft.problemType === "delayed" && (
          <div className="sub-block">
            <ChoiceGroup
              name="vehicleDelay"
              legend="Wie stark war das Fahrzeug verspätet?"
              options={VEHICLE_DELAYS}
              value={draft.vehicleDelay}
              onChange={(v) => update({ vehicleDelay: v })}
              error={errors.vehicleDelay}
            />
          </div>
        )}
      </div>

      {/* Folge der Störung, für beide Wege gleich gefragt */}
      <ChoiceGroup
        name="arrivalDelay"
        legend="Wie viel später angekommen?"
        options={ARRIVAL_DELAYS}
        value={draft.arrivalDelay}
        onChange={(v) => update({ arrivalDelay: v })}
        error={errors.arrivalDelay}
      />

      {/* 15 Information */}
      <ChoiceGroup
        name="infoSource"
        legend="Wurden Sie über die Störung informiert?"
        options={INFO_SOURCES}
        value={draft.infoSource}
        onChange={(v) => update({ infoSource: v })}
        onClear={() => update({ infoSource: null })}
        error={errors.infoSource}
        optional
      />

        </div>
      </section>

      {/* Strecke merken, Kenntnisnahme der Datenschutzerklärung */}
      <div className="card space-y-5">
        <label className="flex cursor-pointer items-start gap-3">
          <input
            type="checkbox"
            checked={remember}
            onChange={(e) => setRemember(e.target.checked)}
            className="mt-0.5 size-5 shrink-0 accent-night"
          />
          <span>
            Meine Strecke auf diesem Gerät merken
            <span className="field-hint block">
              Schule, Schülerticket, Linie, Richtung und Haltestellen bleiben
              nur in diesem Browser gespeichert, getrennt für den Weg zur
              Schule und den Heimweg, und sind beim nächsten Mal vorbelegt.
            </span>
          </span>
        </label>

        <div id="field-privacyAcknowledged" className="scroll-mt-4">
          <label className="flex cursor-pointer items-start gap-3">
            <input
              type="checkbox"
              checked={draft.privacyAcknowledged}
              onChange={(e) => update({ privacyAcknowledged: e.target.checked })}
              aria-describedby={errors.privacyAcknowledged ? "privacy-error" : undefined}
              aria-invalid={errors.privacyAcknowledged ? true : undefined}
              className="mt-0.5 size-5 shrink-0 accent-night"
            />
            <span>
              Ich habe die{" "}
              <Link
                href="/datenschutz"
                target="_blank"
                className="text-link"
              >
                Datenschutzerklärung
              </Link>{" "}
              zur Kenntnis genommen.
            </span>
          </label>
          {errors.privacyAcknowledged && (
            <p id="privacy-error" className="field-error">
              {errors.privacyAcknowledged}
            </p>
          )}
        </div>
      </div>

      {/* Honeypot gegen Bots: für Menschen unsichtbar und nicht erreichbar. */}
      <div aria-hidden="true" className="absolute -left-[9999px] size-px overflow-hidden">
        <label>
          Website (bitte leer lassen)
          <input
            type="text"
            name="website"
            tabIndex={-1}
            autoComplete="off"
            value={honeypot}
            onChange={(e) => setHoneypot(e.target.value)}
          />
        </label>
      </div>

      {submitError && (
        <p
          ref={submitErrorRef}
          tabIndex={-1}
          role="alert"
          className="rounded-r-xl border-l-4 border-danger bg-danger/5 px-4 py-3 font-bold text-danger"
        >
          {submitError}
        </p>
      )}

      <button
        type="submit"
        disabled={submitting}
        className="btn-primary disabled:cursor-wait disabled:opacity-70"
      >
        {submitting ? "Meldung wird gesendet" : "Meldung absenden"}
      </button>
    </form>
  );
}
