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
  SCHOOL_DELAYS,
  SCHOOL_LEVELS,
  TICKET_TYPES,
  VEHICLE_DELAYS,
} from "@/lib/options";
import {
  clearSavedRoute,
  loadSavedRoute,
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
  schoolDelay:
    "Bitte geben Sie an, ob Ihr Kind zu spät in der Schule angekommen ist.",
  infoSource: "Bitte prüfen Sie die Angabe zur Information.",
  privacyAccepted: "Bitte bestätigen Sie den Hinweis zum Datenschutz.",
};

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

function emptyDraft(saved: SavedRoute | null): ReportDraft {
  return {
    reportDate: null,
    schoolId: saved?.schoolId ?? null,
    schoolLevel: saved?.schoolLevel ?? null,
    ticketType: saved?.ticketType ?? null,
    childrenCount: "1",
    lineId: saved?.lineId ?? null,
    directionId: saved?.directionId ?? null,
    fromStopId: saved?.fromStopId ?? null,
    toStopId: saved?.toStopId ?? null,
    // Vorbelegt mit der Einstiegshaltestelle.
    incidentStopId: saved?.fromStopId ?? null,
    scheduledTime: null,
    problemType: null,
    vehicleDelay: null,
    schoolDelay: null,
    infoSource: null,
    privacyAccepted: false,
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
      <h1
        id="danke"
        tabIndex={-1}
        ref={(el) => el?.focus()}
        className="text-2xl leading-tight outline-none"
      >
        Vielen Dank für Ihre Meldung
      </h1>
      <p className="mt-3">
        Der Stadtelternrat Magdeburg wertet alle Meldungen aus und übergibt sie
        gesammelt an die MVB und die Landeshauptstadt Magdeburg.
      </p>
      <p className="mt-3 text-ink/75">
        War auch eine weitere Fahrt betroffen, zum Beispiel ein Anschluss?
        Dann senden Sie bitte für jede Fahrt eine eigene Meldung.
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
  const [saved, setSaved] = useState(() => loadSavedRoute());
  const [draft, setDraft] = useState(() => emptyDraft(saved));
  const [dateMode, setDateMode] = useState<DateMode | null>(null);
  // Solange die Problem-Haltestelle nicht eigens gewählt wurde, folgt sie
  // der Einstiegshaltestelle.
  const [incidentTouched, setIncidentTouched] = useState(false);
  const [remember, setRemember] = useState(saved !== null);
  const [errors, setErrors] = useState<Errors>({});
  const summaryRef = useRef<HTMLDivElement>(null);

  const todayIsSchoolDay = isWeekday(today);
  const lastDay = lastSchoolDay(today);
  // Sofortiger Hinweis, wenn im Datumswähler ein unzulässiger Tag steht.
  // Der native Wähler kann Wochenenden nicht sperren.
  const otherDateProblem =
    dateMode !== "other" || !draft.reportDate || !isIsoDate(draft.reportDate)
      ? undefined
      : draft.reportDate > today
        ? "Der Tag liegt in der Zukunft."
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
  const departureTimes =
    loadedDepartures && loadedDepartures.key === departureKey
      ? loadedDepartures.times
      : [];
  const [manualTime, setManualTime] = useState(false);
  const timeIsSuggested =
    draft.scheduledTime !== null && departureTimes.includes(draft.scheduledTime);
  // Gibt es Vorschläge, wird die Abfahrt aus der Liste gewählt. Steht schon
  // eine Uhrzeit im Formular, die nicht in der Liste ist, bleibt das freie
  // Feld sichtbar, damit keine Angabe unbemerkt mitgeschickt wird.
  const showDepartureSelect =
    departureTimes.length > 0 &&
    !manualTime &&
    (draft.scheduledTime === null || timeIsSuggested);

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
    clearSavedRoute();
    setSaved(null);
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
      saveRoute({
        schoolId: report.schoolId,
        schoolLevel: report.schoolLevel,
        ticketType: report.ticketType,
        lineId: report.lineId,
        directionId: report.directionId,
        fromStopId: report.fromStopId,
        toStopId: report.toStopId,
      });
    } else {
      clearSavedRoute();
    }

    onSubmitted();
  }

  const errorFields = FIELD_ORDER.filter((f) => errors[f]);

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6">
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
          Schule gekommen sind. Bitte senden Sie eine Meldung pro betroffener
          Fahrt.
        </p>
        {saved && (
          <p className="hint-box hint-box-mint mt-4">
            Ihre gespeicherte Strecke ist vorbelegt.{" "}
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
        <h2 id="card-tag" className="card-title">Tag und Schule</h2>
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
            {
              value: "last",
              label: lastSchoolDayLabel(today),
              hint: formatShort(lastDay),
            },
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
              Montag bis Freitag, nicht in der Zukunft.
            </p>
            <PickerInput
              id="reportDateOther"
              type="date"
              placeholder="Datum auswählen"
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

      {/* 2 Schule, 3 Schulbereich */}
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
      {showDepartureSelect ? (
        <div>
          <SearchableSelect
            name="scheduledTime"
            label="Planmäßige Abfahrt"
            hint="Abfahrt laut Fahrplan (Montag bis Freitag) an der Haltestelle, an der das Problem auftrat."
            placeholder="Abfahrt auswählen"
            options={departureTimes.map((time) => ({
              value: time,
              label: `${time} Uhr`,
            }))}
            value={draft.scheduledTime}
            onChange={(time) => update({ scheduledTime: time })}
            error={errors.scheduledTime}
          />
          <button
            type="button"
            onClick={() => setManualTime(true)}
            className="text-link mt-3 text-sm"
          >
            Andere Uhrzeit eingeben
          </button>
        </div>
      ) : (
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
            placeholder="Uhrzeit auswählen"
            value={draft.scheduledTime ?? ""}
            onChange={(e) => update({ scheduledTime: e.target.value || null })}
            aria-describedby={`scheduledTime-hint${errors.scheduledTime ? " scheduledTime-error" : ""}`}
            aria-invalid={errors.scheduledTime ? true : undefined}
            className="mt-3 w-48"
          />
          {departureTimes.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setManualTime(false);
                // Eine frei eingegebene Zeit würde sonst unsichtbar bleiben.
                if (!timeIsSuggested) update({ scheduledTime: null });
              }}
              className="text-link mt-3 text-sm"
            >
              Abfahrt aus dem Fahrplan wählen
            </button>
          )}
          {errors.scheduledTime && (
            <p id="scheduledTime-error" className="field-error">
              {errors.scheduledTime}
            </p>
          )}
        </div>
      )}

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

      {/* 14 Zu spät in der Schule */}
      <ChoiceGroup
        name="schoolDelay"
        legend="Kam Ihr Kind zu spät in der Schule an?"
        options={SCHOOL_DELAYS}
        value={draft.schoolDelay}
        onChange={(v) => update({ schoolDelay: v })}
        error={errors.schoolDelay}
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

      {/* Strecke merken, 16 Datenschutz */}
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
              nur in diesem Browser gespeichert und sind beim nächsten Mal
              vorbelegt.
            </span>
          </span>
        </label>

        <div id="field-privacyAccepted" className="scroll-mt-4">
          <label className="flex cursor-pointer items-start gap-3">
            <input
              type="checkbox"
              checked={draft.privacyAccepted}
              onChange={(e) => update({ privacyAccepted: e.target.checked })}
              aria-describedby={errors.privacyAccepted ? "privacy-error" : undefined}
              aria-invalid={errors.privacyAccepted ? true : undefined}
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
              gelesen und bin mit der Verarbeitung meiner Angaben
              einverstanden.
            </span>
          </label>
          {errors.privacyAccepted && (
            <p id="privacy-error" className="field-error">
              {errors.privacyAccepted}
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
