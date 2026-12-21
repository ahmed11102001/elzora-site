"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useRef, useState, useSyncExternalStore } from "react";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries";
import { Field, Input, Select, Textarea } from "@/components/ui/Field";
import { TurnstileWidget } from "@/components/planner/TurnstileWidget";
import { WhoStep } from "@/components/planner/steps/WhoStep";
import { errorText } from "@/components/planner/steps/types";
import { buildPayload, validateDraft, type PlannerDraft } from "@/components/planner/state";
import { trackOnce } from "@/lib/analytics/browser";
import { captureAttribution, readAttribution } from "@/lib/leads/attribution";
import { countryOptions, formatMonth } from "@/lib/leads/format";
import { postLead, saveReference, type SubmitOutcome } from "@/lib/leads/client";
import { LIMITS, SEASONS } from "@/lib/leads/options";
import type { FieldErrors } from "@/lib/leads/schema";
import { plannerConfirmationPath, privacyPath } from "@/lib/routes";
import { nextMonths, quickDraft, whenToDraft } from "./request-state";

type Problem =
  | "offline"
  | "network"
  | "service"
  | "rateLimited"
  | "captchaFailed"
  | "captchaPending"
  | "validation";

type Props = {
  lang: Locale;
  tripSlug: string;
  tripTitle: string;
  planner: Dictionary["planner"];
  copy: Dictionary["trips"]["request"];
  /** Names of the two steps, for the progress line. */
  stepNames: readonly string[];
  /** Public Turnstile site key. Empty in development without keys. */
  turnstileSiteKey?: string;
};

const REQUEST_TIMEOUT_MS = 20_000;
// Step 1 asks when and who; step 2 asks how to reach the person. Errors are keyed by field path ("childrenAges.1").
const STEP_ONE_FIELDS = [
  "dateMode",
  "arrival",
  "departure",
  "flexibleWhen",
  "adults",
  "children",
  "childrenAges",
];
const inStepOne = (key: string) => STEP_ONE_FIELDS.includes(key.split(".")[0]);
const noopSubscribe = () => () => {};
// "YYYY-M" of the visitor's clock. Empty while the page is prerendered, so the month list never freezes
// at build time: it appears once the browser has told the month.
const readMonthKey = () => {
  const now = new Date();
  return `${now.getFullYear()}-${now.getMonth() + 1}`;
};

// The quick request of a trip (a two-step dialog): 1) when and who, 2) how to reach you. It sends the same lead as the full planner
// (same validation, spam checks, storage and confirmation page), with the trip attached and the questions
// the trip already answers left as "not decided".
export function TripRequest({
  lang,
  tripSlug,
  tripTitle,
  planner,
  copy,
  stepNames,
  turnstileSiteKey,
}: Props) {
  const router = useRouter();
  const [draft, setDraft] = useState<PlannerDraft>(quickDraft);
  const [when, setWhen] = useState("");
  const [step, setStep] = useState<1 | 2>(1);
  const [showErrors, setShowErrors] = useState(false);
  const [serverErrors, setServerErrors] = useState<FieldErrors>({});
  const [problem, setProblem] = useState<Problem | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [token, setToken] = useState<string | null>(null);
  const [captchaNonce, setCaptchaNonce] = useState(0);
  const submittingRef = useRef(false);
  const attempt = useRef<{ key: string; fingerprint: string } | null>(null);

  const monthKey = useSyncExternalStore(noopSubscribe, readMonthKey, () => "");
  const months = useMemo(
    () =>
      nextMonths(monthKey).map((value) => ({
        value: `month:${value}`,
        label: formatMonth(value, lang),
      })),
    [monthKey, lang],
  );
  // The names come from the browser's own language data, which can differ from the server's, so the
  // list is only built once the browser is running (the same moment the month list appears).
  const countries = useMemo(() => (monthKey ? countryOptions(lang) : []), [monthKey, lang]);

  const update = (patch: Partial<PlannerDraft>) => {
    setDraft((current) => ({ ...current, ...patch }));
    setServerErrors({});
    setProblem(null);
  };
  const clientErrors = useMemo(() => validateDraft(draft, lang), [draft, lang]);
  const errors: FieldErrors = showErrors ? { ...clientErrors, ...serverErrors } : {};
  const optional = ` (${planner.common.optional.toLowerCase()})`;

  const failWith = (kind: Problem) => {
    setProblem(kind);
    setSubmitting(false);
    submittingRef.current = false;
    // Turnstile tokens are single use: ask for a fresh one before the next try.
    setToken(null);
    setCaptchaNonce((n) => n + 1);
  };

  const handleOutcome = (outcome: SubmitOutcome) => {
    switch (outcome.kind) {
      case "success":
        saveReference(outcome.referenceCode);
        trackOnce(
          "lead_submit",
          { locale: lang, trip: tripSlug },
          `lead_submit:${outcome.referenceCode}`,
        );
        // replace: Back does not return to a re-submittable form. Stay "submitting" until navigation.
        router.replace(plannerConfirmationPath(lang));
        return;
      case "validation":
        setServerErrors(outcome.fieldErrors);
        setShowErrors(true);
        if (Object.keys(outcome.fieldErrors).some(inStepOne)) setStep(1);
        return failWith("validation");
      case "rate_limited":
        return failWith("rateLimited");
      case "captcha_failed":
        return failWith("captchaFailed");
      case "network":
        return failWith(navigator.onLine ? "network" : "offline");
      default:
        return failWith("service");
    }
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (submittingRef.current) return;
    if (Object.keys(clientErrors).length > 0) {
      setShowErrors(true);
      if (Object.keys(clientErrors).some(inStepOne)) setStep(1);
      else setProblem("validation");
      return;
    }
    if (!navigator.onLine) return setProblem("offline");
    if (turnstileSiteKey && !token) return setProblem("captchaPending");

    submittingRef.current = true;
    setSubmitting(true);
    setProblem(null);

    const attribution = captureAttribution(
      sessionStorage,
      readAttribution({
        search: window.location.search,
        pathname: window.location.pathname,
        referrer: document.referrer,
        ownHost: window.location.host,
      }),
    );
    // Same answers => same idempotency key, so a retry after a lost response can never create a second lead.
    const fingerprint = JSON.stringify(
      buildPayload(draft, { locale: lang, attribution, tripSlug }),
    );
    if (!attempt.current || attempt.current.fingerprint !== fingerprint) {
      attempt.current = { key: crypto.randomUUID(), fingerprint };
    }
    const payload = buildPayload(draft, {
      locale: lang,
      attribution,
      tripSlug,
      idempotencyKey: attempt.current.key,
      turnstileToken: token ?? undefined,
    });

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    try {
      handleOutcome(await postLead(payload, controller.signal));
    } finally {
      clearTimeout(timer);
    }
  };

  const consentError = errorText(planner, errors.consent);
  const stepProps = { copy: planner, locale: lang, draft, update, errors };
  const stepName = stepNames[step - 1];

  const goOn = () => {
    if (Object.keys(clientErrors).some(inStepOne)) {
      setShowErrors(true);
      return;
    }
    setShowErrors(false);
    setStep(2);
  };

  return (
    <form
      onSubmit={
        step === 1
          ? (event) => {
              event.preventDefault();
              goOn();
            }
          : submit
      }
      noValidate
      className="relative grid gap-6"
      aria-label={copy.title}
    >
      {/* Honeypot: invisible to people and assistive tech; bots that fill every field get rejected. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label>
          {planner.review.honeypot}
          <input
            type="text"
            name="hp_field"
            tabIndex={-1}
            autoComplete="off"
            value={draft.website}
            onChange={(event) => setDraft((d) => ({ ...d, website: event.target.value }))}
          />
        </label>
      </div>

      <div>
        <p className="text-xs font-semibold tracking-wider text-accent uppercase">
          {planner.progress.step.replace("{current}", String(step)).replace("{total}", "2")}
          {" · "}
          {stepName}
        </p>
        <div className="mt-2 flex gap-2" aria-hidden>
          {[1, 2].map((n) => (
            <span
              key={n}
              className={`h-1.5 flex-1 rounded-full ${n <= step ? "bg-accent" : "bg-fg/15"}`}
            />
          ))}
        </div>
      </div>

      <p className="text-fg/85">
        {copy.forTrip} <strong className="font-semibold text-fg">{tripTitle}</strong>
      </p>

      {step === 1 && (
        <>
          <Field
            label={copy.when}
            error={errorText(planner, errors.dateMode ?? errors.flexibleWhen)}
          >
            {(props) => (
              <Select
                {...props}
                required
                value={when}
                onChange={(event) => {
                  setWhen(event.target.value);
                  update(whenToDraft(event.target.value));
                }}
              >
                <option value="">{planner.when.choosePlaceholder}</option>
                <option value="undecided">{copy.notSure}</option>
                <option value="any">{planner.when.any}</option>
                <optgroup label={planner.when.seasonsGroup}>
                  {SEASONS.map((season) => (
                    <option key={season} value={`season:${season}`}>
                      {planner.when.seasons[season]}
                    </option>
                  ))}
                </optgroup>
                {months.length > 0 && (
                  <optgroup label={planner.when.monthsGroup}>
                    {months.map((month) => (
                      <option key={month.value} value={month.value}>
                        {month.label}
                      </option>
                    ))}
                  </optgroup>
                )}
              </Select>
            )}
          </Field>

          <WhoStep {...stepProps} />

          <button
            type="submit"
            className="inline-flex w-full cursor-pointer items-center justify-center rounded-full bg-accent px-7 py-4 text-lg font-semibold text-on-accent transition-colors hover:bg-accent-strong"
          >
            {planner.common.continue}
          </button>
        </>
      )}

      {step === 2 && (
        <>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label={planner.contact.fullName} error={errorText(planner, errors.fullName)}>
              {(props) => (
                <Input
                  {...props}
                  type="text"
                  required
                  autoComplete="name"
                  maxLength={LIMITS.nameMax}
                  value={draft.fullName}
                  onChange={(event) => update({ fullName: event.target.value })}
                />
              )}
            </Field>
            <Field label={planner.contact.email} error={errorText(planner, errors.email)}>
              {(props) => (
                <Input
                  {...props}
                  type="email"
                  inputMode="email"
                  required
                  autoComplete="email"
                  autoCapitalize="none"
                  spellCheck={false}
                  maxLength={LIMITS.emailMax}
                  value={draft.email}
                  onChange={(event) => update({ email: event.target.value })}
                />
              )}
            </Field>
            <Field label={planner.contact.country} error={errorText(planner, errors.country)}>
              {(props) => (
                <Select
                  {...props}
                  required
                  autoComplete="country"
                  value={draft.country}
                  onChange={(event) => update({ country: event.target.value })}
                >
                  <option value="">{planner.contact.countryPlaceholder}</option>
                  {countries.map((country) => (
                    <option key={country.code} value={country.code}>
                      {country.name}
                    </option>
                  ))}
                </Select>
              )}
            </Field>
            <Field
              label={`${planner.contact.phone}${optional}`}
              error={errorText(planner, errors.phone)}
            >
              {(props) => (
                <Input
                  {...props}
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  placeholder="+49"
                  maxLength={LIMITS.phoneMax}
                  value={draft.phone}
                  onChange={(event) => update({ phone: event.target.value })}
                />
              )}
            </Field>
          </div>

          <Field
            label={`${planner.contact.notes}${optional}`}
            error={errorText(planner, errors.notes)}
          >
            {(props) => (
              <Textarea
                {...props}
                rows={3}
                maxLength={LIMITS.notesMax}
                placeholder={planner.contact.notesPlaceholder}
                value={draft.notes}
                onChange={(event) => update({ notes: event.target.value })}
              />
            )}
          </Field>

          <div>
            {/* Explicit, unchecked by default, one purpose only (answering this request). */}
            <label className="flex cursor-pointer items-start gap-3">
              <input
                type="checkbox"
                checked={draft.consent}
                onChange={(event) => update({ consent: event.target.checked })}
                aria-invalid={consentError ? true : undefined}
                aria-describedby={consentError ? "trip-consent-error" : undefined}
                className="mt-1 size-6 shrink-0 cursor-pointer accent-accent"
              />
              <span className="text-sm leading-relaxed text-fg/85">
                {planner.review.consent.before}
                <Link
                  href={privacyPath(lang)}
                  target="_blank"
                  rel="noopener"
                  className="text-accent underline underline-offset-4"
                >
                  {planner.review.consent.link}
                </Link>
                {planner.review.consent.after}
              </span>
            </label>
            {consentError && (
              <p id="trip-consent-error" role="alert" className="mt-2 text-sm text-red-300">
                {consentError}
              </p>
            )}
          </div>

          {turnstileSiteKey && (
            <TurnstileWidget
              siteKey={turnstileSiteKey}
              locale={lang}
              resetNonce={captchaNonce}
              onToken={setToken}
              label={planner.review.captchaLabel}
              loadingLabel={planner.review.captchaLoading}
            />
          )}

          {problem && (
            <p role="alert" className="text-sm text-red-300">
              {planner.status[problem]}
            </p>
          )}

          <div>
            <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
              <button
                type="button"
                onClick={() => setStep(1)}
                disabled={submitting}
                className="min-h-12 cursor-pointer rounded-full px-5 font-semibold text-fg/80 transition-colors hover:text-accent disabled:opacity-50"
              >
                {planner.common.back}
              </button>
              <button
                type="submit"
                disabled={submitting}
                aria-busy={submitting}
                className="inline-flex items-center justify-center rounded-full bg-accent px-7 py-4 text-lg font-semibold text-on-accent transition-colors hover:bg-accent-strong disabled:cursor-wait disabled:opacity-70"
              >
                {submitting ? planner.review.submitting : copy.submit}
              </button>
            </div>
            <p className="mt-3 text-sm text-fg/70">{planner.review.reassurance}</p>
          </div>
        </>
      )}
    </form>
  );
}
