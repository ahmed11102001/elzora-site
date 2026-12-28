"use client";

import { useT } from "../i18n/client";
import { translateMissing } from "../i18n/dynamic";
import { ChipField } from "./ChipField";
import type { KnownChip } from "./chip-values";
import { useActionState, useEffect, useMemo, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Badge, Card, buttonClass } from "../ui/primitives";
import { AreaField, CheckField, InputField, SelectField } from "../ui/fields";
import type { SupabasePublic } from "../media/PhotoUploader";
import { PhotoManager } from "./PhotoManager";
import { saveTrip, type SaveState } from "./actions";
import { photoThumb, type PhotoOption } from "./taxonomy";
import { LIMITS, SEO_GUIDE, emptyDay, emptyTranslation } from "./constants";
import {
  dayGap,
  duplicateDay,
  fromPhotoList,
  matchDays,
  moveItem,
  parseProgram,
  photoList,
  slugify,
  startFromEnglish,
} from "./editor-helpers";
import { clip } from "./autofill";
import { missingToPublish, suggestions } from "./quick-check";
import type {
  BudgetCategory,
  DayDraft,
  Locale,
  MediaRef,
  TranslationDraft,
  TripDraft,
  TripStatus,
} from "./model";

// The trip editor. One client component holds the whole draft and posts it as a single JSON document
// to the saveTrip server action, which validates everything again. Status changes (review, archive,
// delete…) are separate forms rendered by the page: they are not part of "Save".

type Option = { id: string; label: string };

export type TripEditorProps = {
  /** The trip's id, or "new" for a trip that is not saved yet (the first save creates it). */
  tripId: string;
  initial: TripDraft;
  statuses: Record<Locale, TripStatus | null>;
  initialTab: Locale;
  /** Status panel for a saved trip: unpublish, duplicate, archive, delete (server rendered forms). */
  manage: ReactNode;
  /** Whether this person may publish (otherwise the main button submits for review). */
  canPublish: boolean;
  /** Where the preview of the saved trip opens, null for a trip that is not saved yet. */
  previewHref: (locale: Locale) => string | null;
  chips: KnownChip[];
  destinations: Option[];
  photos: PhotoOption[];
  /** Photo upload: public Supabase settings and whether the server side is set up. */
  upload: { supabase: SupabasePublic | null; enabled: boolean };
  budgetCategories: BudgetCategory[];
  persistent: boolean;
};

const LANGUAGE: Record<Locale, string> = { en: "English", de: "German" };
const PATH_PREFIX: Record<Locale, string> = { en: "/en/trips/", de: "/de/reisen/" };
const STATUS_TONE = { draft: "neutral", review: "warn", published: "ok" } as const;
const STATUS_LABEL = { draft: "Draft", review: "In review", published: "Published" } as const;
const BUDGET_LABEL: Record<string, string> = {
  lt1000: "Under €1,000",
  "1000-1500": "€1,000 – 1,500",
  "1500-2500": "€1,500 – 2,500",
  "2500-4000": "€2,500 – 4,000",
  "4000+": "€4,000 and more",
};

const count = (value: string, max: number) => `${value.length}/${max}`;
const toLines = (items: string[]) => items.join("\n");
const fromLines = (value: string) => value.split("\n");

function CheckGroup({
  legend,
  options,
  selected,
  onChange,
}: {
  legend: string;
  options: Option[];
  selected: string[];
  onChange: (next: string[]) => void;
}) {
  return (
    <fieldset>
      <legend className="mb-1.5 text-sm font-semibold text-ink">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => {
          const on = selected.includes(option.id);
          return (
            <label
              key={option.id}
              className={cn(
                "inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border px-3 text-sm",
                on ? "border-ink bg-ink text-sand" : "border-ink/25 bg-white text-ink",
              )}
            >
              <input
                type="checkbox"
                className="sr-only"
                checked={on}
                onChange={() =>
                  onChange(
                    on ? selected.filter((id) => id !== option.id) : [...selected, option.id],
                  )
                }
              />
              {option.label}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

function PhotoPicker({
  id,
  label,
  photos,
  value,
  onChange,
  allowNone,
}: {
  id: string;
  label: string;
  photos: PhotoOption[];
  value: string;
  onChange: (next: string) => void;
  allowNone: boolean;
}) {
  const tr = useT();
  const chosen = photos.find((p) => p.id === value);
  return (
    <div className="grid gap-2">
      <SelectField id={id} label={label} value={value} onChange={(e) => onChange(e.target.value)}>
        {allowNone && <option value="">{tr("None")}</option>}
        {!allowNone && value === "" && <option value="">{tr("Choose a photo…")}</option>}
        {photos.map((photo) => (
          <option key={photo.id} value={photo.id}>
            {photo.id}
          </option>
        ))}
      </SelectField>
      {chosen && (
        <div className="flex items-center gap-3 text-xs text-ink/65">
          {/* eslint-disable-next-line @next/next/no-img-element -- admin preview of a local file */}
          <img
            src={photoThumb(chosen.id)}
            alt=""
            width={96}
            height={64}
            className="h-16 w-24 rounded-md object-cover"
          />
          <span>{chosen.credit}</span>
        </div>
      )}
    </div>
  );
}

export function TripEditor(props: TripEditorProps) {
  const tr = useT();
  const { tripId, initial, statuses, chips, destinations, budgetCategories } = props;
  const [library, setLibrary] = useState<PhotoOption[]>(props.photos);
  const [draft, setDraft] = useState<TripDraft>(initial);
  const [tab, setTab] = useState<Locale>(props.initialTab); // language shown under Advanced
  const [state, action, pending] = useActionState<SaveState, FormData>(saveTrip, {});

  const dirty = useMemo(() => JSON.stringify(draft) !== JSON.stringify(initial), [draft, initial]);
  const [slugUnlocked, setSlugUnlocked] = useState<Record<Locale, boolean>>({
    en: false,
    de: false,
  });
  const [dragDay, setDragDay] = useState<{ locale: Locale; index: number } | null>(null);
  const [backup, setBackup] = useState<TripDraft | null>(null);

  // Leaving with unsaved changes: the browser asks first.
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  // A copy of the unsaved draft is kept in this browser, so a crash or a closed tab does not lose the work.
  // It belongs to one saved version: after a save (a new version) the old copy is dropped.
  const storeKey = `elzora-trip-draft:${tripId}`;
  const base = useMemo(() => JSON.stringify(initial), [initial]);
  useEffect(() => {
    let timer: number | undefined;
    try {
      const raw = window.localStorage.getItem(storeKey);
      if (!raw) return;
      const saved = JSON.parse(raw) as { base: string; draft: TripDraft };
      if (saved.base === base && JSON.stringify(saved.draft) !== base) {
        timer = window.setTimeout(() => setBackup(saved.draft), 0);
      } else {
        window.localStorage.removeItem(storeKey);
      }
    } catch {
      /* storage may be blocked: the editor works without it */
    }
    return () => {
      if (timer !== undefined) window.clearTimeout(timer);
    };
  }, [storeKey, base]);
  useEffect(() => {
    if (!dirty) return;
    const timer = window.setTimeout(() => {
      try {
        window.localStorage.setItem(storeKey, JSON.stringify({ base, draft }));
      } catch {
        /* ignore */
      }
    }, 800);
    return () => window.clearTimeout(timer);
  }, [dirty, draft, base, storeKey]);
  const dropBackup = () => {
    try {
      window.localStorage.removeItem(storeKey);
    } catch {
      /* ignore */
    }
    setBackup(null);
  };

  const patch = (changes: Partial<TripDraft>) => setDraft((d) => ({ ...d, ...changes }));
  const patchT = (locale: Locale, changes: Partial<TranslationDraft>) =>
    setDraft((d) => {
      const current = d.translations[locale];
      if (!current) return d;
      return { ...d, translations: { ...d.translations, [locale]: { ...current, ...changes } } };
    });

  const setDays = (locale: Locale, next: DayDraft[]) =>
    patchT(locale, { itinerary: next.map((day, index) => ({ ...day, dayNumber: index + 1 })) });
  const patchDay = (locale: Locale, index: number, changes: Partial<DayDraft>) => {
    const list = draft.translations[locale]?.itinerary ?? [];
    setDays(
      locale,
      list.map((day, i) => (i === index ? { ...day, ...changes } : day)),
    );
  };
  const moveDay = (locale: Locale, index: number, by: -1 | 1) => {
    const list = [...(draft.translations[locale]?.itinerary ?? [])];
    const target = index + by;
    if (target < 0 || target >= list.length) return;
    [list[index], list[target]] = [list[target], list[index]];
    setDays(locale, list);
  };

  const lengthTone = (len: number, guide: { min: number; max: number }) =>
    len === 0
      ? "text-ink/55"
      : len < guide.min || len > guide.max
        ? "text-amber-800"
        : "text-emerald-800";

  const missing = (locale: Locale) => (
    <div className="grid gap-3 rounded-xl border border-dashed border-ink/25 p-5">
      <p className="text-sm text-ink/70">
        {tr(
          "There is no {language} translation yet. The trip stays English-only until you add one and publish it.",
          { language: tr(LANGUAGE[locale]) },
        )}
      </p>
      <div>
        <button
          type="button"
          className={buttonClass()}
          onClick={() =>
            setDraft((d) => ({
              ...d,
              translations: { ...d.translations, [locale]: emptyTranslation() },
            }))
          }
        >
          {tr("Add {language} translation", { language: tr(LANGUAGE[locale]) })}
        </button>
      </div>
    </div>
  );

  const titleSummary = (locale: Locale) => {
    const t = draft.translations[locale];
    if (!t) return missing(locale);
    return (
      <>
        <InputField
          id={`field-title-${locale}`}
          label={tr("Title ({language})", { language: tr(LANGUAGE[locale]) })}
          value={t.title}
          maxLength={LIMITS.title}
          counter={count(t.title, LIMITS.title)}
          onChange={(e) => {
            const title = e.target.value;
            // The slug follows the title until someone edits it, and never changes on a live page.
            const follows =
              statuses[locale] !== "published" && (t.slug === "" || t.slug === slugify(t.title));
            patchT(locale, follows ? { title, slug: slugify(title) } : { title });
          }}
        />
        <AreaField
          id={`field-summary-${locale}`}
          label={tr("Short description")}
          hint={tr("Shown on the trip card and at the top of the trip page.")}
          rows={3}
          value={t.summary}
          maxLength={LIMITS.summary}
          counter={count(t.summary, LIMITS.summary)}
          onChange={(e) => patchT(locale, { summary: e.target.value })}
        />
      </>
    );
  };

  const moreText = (locale: Locale) => {
    const t = draft.translations[locale];
    if (!t) return missing(locale);
    return (
      <>
        <InputField
          id={`subtitle-${locale}`}
          label={tr("Subtitle")}
          value={t.subtitle}
          maxLength={LIMITS.subtitle}
          counter={count(t.subtitle, LIMITS.subtitle)}
          onChange={(e) => patchT(locale, { subtitle: e.target.value })}
        />
        <AreaField
          id={`description-${locale}`}
          label={tr("Long description")}
          rows={8}
          value={t.description}
          maxLength={LIMITS.description}
          counter={count(t.description, LIMITS.description)}
          onChange={(e) => patchT(locale, { description: e.target.value })}
        />
        <AreaField
          id={`highlights-${locale}`}
          label={tr("Highlights")}
          hint={tr("One per line.")}
          rows={5}
          value={toLines(t.highlights)}
          onChange={(e) => patchT(locale, { highlights: fromLines(e.target.value) })}
        />
      </>
    );
  };

  const textFieldsBasic = () => titleSummary("en");
  const textFieldsMore = (locale: Locale) => moreText(locale);
  const textFields = (locale: Locale) =>
    draft.translations[locale] ? (
      <div className="grid gap-5">
        {titleSummary(locale)}
        {moreText(locale)}
      </div>
    ) : (
      missing(locale)
    );

  const inclusionFields = (locale: Locale) => {
    const t = draft.translations[locale];
    if (!t) return missing(locale);
    return (
      <div className="grid gap-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <AreaField
            id={`inclusions-${locale}`}
            label={tr("Included")}
            hint={tr("One per line. Leave empty until the real program is confirmed.")}
            rows={5}
            value={toLines(t.inclusions)}
            onChange={(e) => patchT(locale, { inclusions: fromLines(e.target.value) })}
          />
          <AreaField
            id={`exclusions-${locale}`}
            label={tr("Not included")}
            hint={tr("One per line.")}
            rows={5}
            value={toLines(t.exclusions)}
            onChange={(e) => patchT(locale, { exclusions: fromLines(e.target.value) })}
          />
        </div>
        <InputField
          id={`priceNote-${locale}`}
          label={tr("Price note")}
          hint={tr(
            "For example “per person, based on two travelers”. Only with a confirmed price.",
          )}
          value={t.priceNote}
          maxLength={LIMITS.priceNote}
          onChange={(e) => patchT(locale, { priceNote: e.target.value })}
        />
      </div>
    );
  };

  const itinerary = (locale: Locale) => {
    const t = draft.translations[locale];
    if (!t) return missing(locale);
    const days = t.itinerary;
    return (
      <section aria-labelledby={`itinerary-title-${locale}`} className="grid gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 id={`itinerary-title-${locale}`} className="font-display text-xl font-semibold">
            {tr("Day-by-day itinerary ({n} of {total})", {
              n: days.length,
              total: draft.flexibleDuration ? "–" : draft.durationDays,
            })}
          </h3>
          {locale === "de" && draft.translations.en.itinerary.length > 0 && (
            <button
              type="button"
              className={buttonClass("ghost")}
              onClick={() =>
                setDays(
                  "de",
                  draft.translations.en.itinerary.map((d) => ({
                    ...emptyDay(d.dayNumber),
                    destinationId: d.destinationId,
                  })),
                )
              }
            >
              {tr("Copy day structure from English")}
            </button>
          )}
        </div>
        {!draft.flexibleDuration && dayGap(days, draft.durationDays) !== 0 && (
          <div className="flex flex-wrap items-center gap-3 rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-900">
            <span>
              {tr("The duration is {total} days and this itinerary has {n}.", {
                total: draft.durationDays,
                n: days.length,
              })}
            </span>
            <button
              type="button"
              className={buttonClass("ghost")}
              onClick={() => setDays(locale, matchDays(days, draft.durationDays))}
            >
              {tr("Match the duration")}
            </button>
          </div>
        )}
        {days.map((day, index) => (
          <div
            key={index}
            onDragOver={(e) => {
              if (dragDay?.locale === locale) e.preventDefault();
            }}
            onDrop={(e) => {
              e.preventDefault();
              if (dragDay?.locale === locale) setDays(locale, moveItem(days, dragDay.index, index));
              setDragDay(null);
            }}
            className="grid gap-3 rounded-xl border border-ink/10 p-4"
          >
            <p className="flex items-center gap-2 text-sm font-semibold text-ink/70">
              <span
                draggable
                onDragStart={(e) => {
                  setDragDay({ locale, index });
                  e.dataTransfer.effectAllowed = "move";
                  e.dataTransfer.setData("text/plain", String(index));
                }}
                onDragEnd={() => setDragDay(null)}
                title={tr("Drag to reorder the day")}
                aria-hidden
                className="cursor-grab text-lg leading-none text-ink/40 select-none"
              >
                ⠿
              </span>
              {tr("Day {n}", { n: day.dayNumber })}
            </p>
            <InputField
              id={`day-${locale}-${index}-title`}
              label={tr("Title")}
              value={day.title}
              maxLength={LIMITS.dayTitle}
              onChange={(e) => patchDay(locale, index, { title: e.target.value })}
            />
            <AreaField
              id={`day-${locale}-${index}-description`}
              label={tr("Description")}
              rows={3}
              value={day.description}
              maxLength={LIMITS.dayDescription}
              onChange={(e) => patchDay(locale, index, { description: e.target.value })}
            />
            <div className="grid gap-3 sm:grid-cols-2">
              <SelectField
                id={`day-${locale}-${index}-destination`}
                label={tr("Destination")}
                value={day.destinationId}
                onChange={(e) => patchDay(locale, index, { destinationId: e.target.value })}
              >
                <option value="">{tr("None")}</option>
                {destinations.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.label}
                  </option>
                ))}
              </SelectField>
              <AreaField
                id={`day-${locale}-${index}-highlights`}
                label={tr("Day highlights (optional)")}
                hint={tr("One per line.")}
                rows={2}
                value={toLines(day.highlights)}
                onChange={(e) => patchDay(locale, index, { highlights: fromLines(e.target.value) })}
              />
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                className={buttonClass("ghost")}
                disabled={index === 0}
                onClick={() => moveDay(locale, index, -1)}
              >
                {tr("Move up")}
              </button>
              <button
                type="button"
                className={buttonClass("ghost")}
                disabled={index === days.length - 1}
                onClick={() => moveDay(locale, index, 1)}
              >
                {tr("Move down")}
              </button>
              <button
                type="button"
                className={buttonClass("ghost")}
                onClick={() =>
                  setDays(
                    locale,
                    days.filter((_, i) => i !== index),
                  )
                }
              >
                {tr("Remove day")}
              </button>
              <button
                type="button"
                className={buttonClass("ghost")}
                disabled={days.length >= LIMITS.days}
                onClick={() => setDays(locale, duplicateDay(days, index))}
              >
                {tr("Duplicate day")}
              </button>
            </div>
          </div>
        ))}
        <div>
          <button
            type="button"
            className={buttonClass("ghost")}
            disabled={days.length >= LIMITS.days}
            onClick={() => setDays(locale, [...days, emptyDay(days.length + 1)])}
          >
            {tr("Add day")}
          </button>
        </div>
      </section>
    );
  };

  const seoFields = (locale: Locale) => {
    const t = draft.translations[locale];
    if (!t) return missing(locale);
    const titleLen = t.metaTitle.length;
    const descLen = t.metaDescription.length;
    const slugLocked = statuses[locale] === "published" && !slugUnlocked[locale];
    return (
      <section aria-labelledby={`seo-title-${locale}`} className="grid gap-4">
        <h3 id={`seo-title-${locale}`} className="font-display text-xl font-semibold">
          {tr("Search appearance ({language})", { language: tr(LANGUAGE[locale]) })}
        </h3>
        <InputField
          id={`field-slug-${locale}`}
          label={tr("URL slug")}
          hint={`${tr("Public address: {path}. Each language has its own slug.", {
            path: `${PATH_PREFIX[locale]}${t.slug || "your-slug"}`,
          })} ${slugLocked ? tr("This page is live, so the slug is locked.") : tr("Changing the slug of a live page creates a redirect.")}`}
          value={t.slug}
          maxLength={LIMITS.slug}
          autoCapitalize="none"
          spellCheck={false}
          readOnly={slugLocked}
          onChange={(e) => patchT(locale, { slug: e.target.value.toLowerCase() })}
        />
        {slugLocked && (
          <div className="-mt-2">
            <button
              type="button"
              className={buttonClass("ghost")}
              onClick={() => setSlugUnlocked((u) => ({ ...u, [locale]: true }))}
            >
              {tr("Change the slug anyway (visitors are redirected)")}
            </button>
          </div>
        )}
        <InputField
          id={`metaTitle-${locale}`}
          label={tr("SEO title")}
          hint={tr("Left empty, it is made from the title when you save.")}
          placeholder={clip(t.title, SEO_GUIDE.title.max)}
          value={t.metaTitle}
          maxLength={LIMITS.metaTitle}
          counter={tr("{n} (aim for {min}–{max})", { n: titleLen, ...SEO_GUIDE.title })}
          onChange={(e) => patchT(locale, { metaTitle: e.target.value })}
        />
        <AreaField
          id={`metaDescription-${locale}`}
          label={tr("SEO description")}
          hint={tr("Left empty, it is made from the summary when you save.")}
          placeholder={clip(t.summary, SEO_GUIDE.description.max)}
          rows={3}
          value={t.metaDescription}
          maxLength={LIMITS.metaDescription}
          counter={tr("{n} (aim for {min}–{max})", { n: descLen, ...SEO_GUIDE.description })}
          onChange={(e) => patchT(locale, { metaDescription: e.target.value })}
        />
        <p className="-mt-2 text-xs">
          <span className={lengthTone(titleLen, SEO_GUIDE.title)}>{tr("Title length")}</span> ·{" "}
          <span className={lengthTone(descLen, SEO_GUIDE.description)}>
            {tr("Description length")}
          </span>{" "}
          <span className="text-ink/55">{tr("(guidance only, it never blocks saving)")}</span>
        </p>
        <PhotoPicker
          id={`ogImage-${locale}`}
          label={tr("Social sharing image (Open Graph)")}
          photos={library}
          allowNone
          value={t.ogImage}
          onChange={(ogImage) =>
            patchT(locale, { ogImage: ogImage as TranslationDraft["ogImage"] })
          }
        />
        <InputField
          id={`canonical-${locale}`}
          label={tr("Canonical address override")}
          hint={tr("Almost always empty. Only for a page whose content lives on another address.")}
          value={t.canonicalOverride}
          maxLength={LIMITS.canonical}
          inputMode="url"
          onChange={(e) => patchT(locale, { canonicalOverride: e.target.value })}
        />
        <CheckField
          id={`noindex-${locale}`}
          label={tr("Hide this page from search engines (noindex)")}
          checked={t.noindex}
          onChange={(e) => patchT(locale, { noindex: e.target.checked })}
        />
        <div
          aria-label={tr("Search result preview")}
          className="rounded-xl border border-ink/10 bg-[#f7f4ee] p-4"
        >
          <p className="text-xs text-ink/55">{tr("Preview")}</p>
          <p className="mt-1 truncate text-lg text-[#1a0dab]">
            {t.metaTitle || t.title || tr("Page title")}
          </p>
          <p className="truncate text-sm text-emerald-800">
            {PATH_PREFIX[locale]}
            {t.slug || "your-slug"}
          </p>
          <p className="mt-0.5 line-clamp-2 text-sm text-ink/75">
            {t.metaDescription || t.summary || tr("The description search engines may show.")}
          </p>
        </div>
      </section>
    );
  };

  const tripPhotos = photoList(draft);
  const setTripPhotos = (list: MediaRef[]) => patch(fromPhotoList(list));
  const missingEn = missingToPublish(draft, "en");
  const missingDe = draft.translations.de ? missingToPublish(draft, "de") : [];
  const hints = suggestions(draft);
  const [paste, setPaste] = useState("");
  const [pasteNote, setPasteNote] = useState("");

  const removeDe = () =>
    draft.translations.de && statuses.de === "draft" ? (
      <div>
        <button
          type="button"
          className={buttonClass("ghost")}
          onClick={() => setDraft((d) => ({ ...d, translations: { ...d.translations, de: null } }))}
        >
          {tr("Remove German version")}
        </button>
      </div>
    ) : null;

  const germanStatus = () => {
    const status = statuses.de;
    return (
      <div className="grid gap-3 rounded-xl border border-ink/10 p-4">
        <p className="flex items-center gap-2 text-sm font-semibold">
          {tr("German status")}{" "}
          {status ? (
            <Badge tone={STATUS_TONE[status]}>{tr(STATUS_LABEL[status])}</Badge>
          ) : (
            <Badge tone="soon">{tr("Not saved yet")}</Badge>
          )}
        </p>
        {status === "published" ? (
          <p className="text-sm text-emerald-800">{tr("Live. Changes go live when you save.")}</p>
        ) : missingDe.length > 0 ? (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm text-ink/60">{tr("Still missing in German:")}</span>
            {missingDe.slice(0, 4).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => jump(item.anchor)}
                className="rounded-full border border-amber-300 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-900"
              >
                {translateMissing(tr, item.text)}
              </button>
            ))}
          </div>
        ) : (
          <p className="text-sm text-emerald-800">
            {tr("The German version is ready to publish.")}
          </p>
        )}
        {status !== "published" && props.canPublish && tripId !== "new" && (
          <div>
            <button
              type="submit"
              form="trip-form"
              name="intent"
              value="publish:de"
              disabled={pending || missingDe.length > 0}
              onClick={(e) => {
                if (
                  !window.confirm(
                    tr("Publish the German version? It goes live on the public site now."),
                  )
                )
                  e.preventDefault();
              }}
              className={buttonClass("ghost")}
            >
              {tr("Publish German")}
            </button>
          </div>
        )}
      </div>
    );
  };

  const jump = (anchor: string) => {
    const el = document.getElementById(anchor);
    if (!el) return;
    const details = el.closest("details");
    if (details) details.open = true;
    el.scrollIntoView({ behavior: "smooth", block: "center" });
    const focusable = el.matches("input,textarea,select,button")
      ? el
      : el.querySelector("input,textarea,select,button");
    (focusable as HTMLElement | null)?.focus({ preventScroll: true });
  };

  const splitProgram = () => {
    const days = parseProgram(paste);
    if (days.length === 0) {
      setPasteNote(
        tr(
          "No days found. Start each day on its own line with “Day 1”, or separate days with a blank line.",
        ),
      );
      return;
    }
    const existing = draft.translations.en.itinerary.some((d) => d.title || d.description);
    if (existing && !window.confirm(tr("Replace the days you already wrote?"))) return;
    setDraft((d) => ({
      ...d,
      durationDays: Math.min(90, Math.max(1, days.length)),
      translations: { ...d.translations, en: { ...d.translations.en, itinerary: days } },
    }));
    setPaste("");
    setPasteNote(tr("{n} days added. Check them below.", { n: days.length }));
  };

  const sectionTitle = (n: number, title: string, note?: string) => (
    <div className="flex flex-wrap items-baseline gap-x-3">
      <h2 className="font-display text-2xl font-semibold">
        <span className="me-2 text-gold">{n}</span>
        {title}
      </h2>
      {note && <span className="text-sm text-ink/60">{note}</span>}
    </div>
  );

  const placesAndChips = (
    <>
      <div id="field-places">
        <CheckGroup
          legend={tr("Places on the trip")}
          options={destinations}
          selected={draft.destinationIds}
          onChange={(destinationIds) => patch({ destinationIds })}
        />
      </div>
      <ChipField
        known={chips}
        selected={draft.styleIds}
        onChange={(styleIds) => patch({ styleIds })}
      />
    </>
  );

  const body = (
    <div className="grid gap-6">
      <Card className="grid gap-4">
        {sectionTitle(1, tr("Photos"), tr("The first photo is the main image."))}
        <div id="field-photos">
          <PhotoManager
            library={library}
            onLibraryAdd={(photo) => setLibrary((list) => [photo, ...list])}
            list={tripPhotos}
            onChange={setTripPhotos}
            titles={{ en: draft.translations.en.title, de: draft.translations.de?.title ?? "" }}
            upload={props.upload}
          />
        </div>
      </Card>

      <Card className="grid gap-5">
        {sectionTitle(2, tr("The basics"))}
        {textFieldsBasic()}
        <div className="grid gap-4 sm:grid-cols-2">
          <InputField
            id="field-days"
            label={tr("Days")}
            type="number"
            inputMode="numeric"
            min={1}
            max={90}
            value={draft.durationDays}
            onChange={(e) => patch({ durationDays: Number(e.target.value) || 0 })}
          />
          <InputField
            id="field-price"
            label={tr("Price from (EUR)")}
            type="number"
            inputMode="decimal"
            min={0}
            value={draft.priceFromEUR ?? ""}
            hint={tr("Shown as “from €…” on the trip card.")}
            onChange={(e) =>
              patch({ priceFromEUR: e.target.value === "" ? null : Number(e.target.value) })
            }
          />
        </div>
        {placesAndChips}
        <details className="rounded-xl border border-ink/10 p-4">
          <summary className="cursor-pointer text-sm font-semibold">
            {tr("More details (optional): subtitle, long text, highlights, what is included")}
          </summary>
          <div className="mt-4 grid gap-5">
            {textFieldsMore("en")}
            {inclusionFields("en")}
            <div className="grid gap-4 sm:grid-cols-2">
              <SelectField
                id="budgetCategory"
                label={tr("Budget category")}
                value={draft.budgetCategory}
                onChange={(e) => patch({ budgetCategory: e.target.value as BudgetCategory | "" })}
              >
                <option value="">{tr("Not set")}</option>
                {budgetCategories.map((b) => (
                  <option key={b} value={b}>
                    {BUDGET_LABEL[b] ?? b}
                  </option>
                ))}
              </SelectField>
            </div>
            <CheckField
              id="flexibleDuration"
              label={tr("Flexible duration")}
              hint={tr("The program may have a different number of days than the duration above.")}
              checked={draft.flexibleDuration}
              onChange={(e) => patch({ flexibleDuration: e.target.checked })}
            />
          </div>
        </details>
      </Card>

      <Card className="grid gap-4">
        {sectionTitle(3, tr("Program"), tr("Optional. Day by day, if you have it."))}
        <div id="field-program-en" className="grid gap-4">
          <details className="rounded-xl border border-dashed border-ink/25 p-4">
            <summary className="cursor-pointer text-sm font-semibold">
              {tr("Paste the whole program and split it into days")}
            </summary>
            <div className="mt-3 grid gap-3">
              <AreaField
                id="program-paste"
                label={tr("Program text")}
                hint={tr(
                  "Start each day with “Day 1: Title”. Without “Day” lines, separate the days with a blank line.",
                )}
                rows={8}
                value={paste}
                onChange={(e) => setPaste(e.target.value)}
              />
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  className={buttonClass("ghost")}
                  onClick={splitProgram}
                  disabled={!paste.trim()}
                >
                  {tr("Split into days")}
                </button>
                {pasteNote && (
                  <span role="status" className="text-sm text-ink/70">
                    {pasteNote}
                  </span>
                )}
              </div>
            </div>
          </details>
          {itinerary("en")}
        </div>
      </Card>

      <Card className="grid gap-4">
        <details id="field-translation-de" open={Boolean(initial.translations.de)}>
          <summary className="cursor-pointer">
            <span className="font-display text-2xl font-semibold">
              <span className="me-2 text-gold">4</span>
              {tr("German version")}
            </span>{" "}
            <span className="text-sm text-ink/60">
              {tr("Optional.")} {draft.translations.de ? "" : tr("Closed until you need it.")}
            </span>
          </summary>
          <div className="mt-5 grid gap-6">
            {draft.translations.de ? (
              <>
                <div className="flex flex-wrap items-center gap-3 rounded-lg bg-ink/5 px-4 py-3 text-sm text-ink/75">
                  <span>
                    {tr("Empty German fields are filled with the English text, to translate.")}
                  </span>
                  <button
                    type="button"
                    className={buttonClass("ghost")}
                    onClick={() =>
                      draft.translations.de &&
                      patchT("de", startFromEnglish(draft.translations.en, draft.translations.de))
                    }
                  >
                    {tr("Copy English as a starting point")}
                  </button>
                </div>
                {textFields("de")}
                {inclusionFields("de")}
                <div id="field-program-de">{itinerary("de")}</div>
                {germanStatus()}
                {removeDe()}
              </>
            ) : (
              missing("de")
            )}
          </div>
        </details>
      </Card>

      <Card className="grid gap-4">
        <details>
          <summary className="cursor-pointer">
            <span className="font-display text-2xl font-semibold">{tr("Advanced")}</span>{" "}
            <span className="text-sm text-ink/60">
              {tr("Web address, search appearance and sharing image. Filled in for you.")}
            </span>
          </summary>
          <div className="mt-5 grid gap-5">
            <div role="tablist" aria-label={tr("Language")} className="flex flex-wrap gap-2">
              {(["en", "de"] as const).map((locale) => {
                const status = statuses[locale];
                const exists = draft.translations[locale] !== null;
                return (
                  <button
                    key={locale}
                    type="button"
                    role="tab"
                    id={`locale-${locale}`}
                    aria-selected={tab === locale}
                    onClick={() => setTab(locale)}
                    className={cn(
                      "inline-flex min-h-11 items-center gap-2 rounded-lg border px-4 text-sm font-semibold",
                      tab === locale
                        ? "border-ink bg-ink text-sand"
                        : "border-ink/25 bg-white text-ink",
                    )}
                  >
                    {tr(LANGUAGE[locale])}
                    {exists && status ? (
                      <Badge tone={STATUS_TONE[status]}>{tr(STATUS_LABEL[status])}</Badge>
                    ) : (
                      <Badge tone="soon">{exists ? tr("New") : tr("Not added")}</Badge>
                    )}
                  </button>
                );
              })}
            </div>
            <div role="tabpanel" aria-labelledby={`locale-${tab}`} className="grid gap-5">
              {seoFields(tab)}
            </div>
          </div>
        </details>
      </Card>

      {props.manage}
    </div>
  );

  const pt = draft.translations.en;
  const cover = draft.mainImage?.photoId ? photoThumb(draft.mainImage.photoId) : "";
  const preview = (
    <aside
      aria-label={tr("Trip card preview")}
      className="grid content-start gap-3 lg:sticky lg:top-4"
    >
      <Card className="grid gap-3">
        <h2 className="font-display text-lg font-semibold">{tr("How the card looks")}</h2>
        <div className="overflow-hidden rounded-xl border border-ink/10 bg-white">
          {cover ? (
            // eslint-disable-next-line @next/next/no-img-element -- admin preview
            <img src={cover} alt="" className="h-36 w-full object-cover" />
          ) : (
            <div className="flex h-36 items-center justify-center bg-ink/10 text-xs text-ink/50">
              {tr("No photo yet")}
            </div>
          )}
          <div className="grid gap-1 p-3">
            <p className="font-display text-lg leading-tight font-semibold">
              {pt.title || tr("Trip title")}
            </p>
            <p className="line-clamp-3 text-sm text-ink/75">
              {pt.summary || tr("The short description.")}
            </p>
            <p className="mt-1 text-xs font-semibold text-ink/70">
              {tr("{n} days", { n: draft.durationDays || "?" })}
              {draft.priceFromEUR !== null && tr(" · from €{price}", { price: draft.priceFromEUR })}
            </p>
            {draft.styleIds.length > 0 && (
              <p className="mt-1 flex flex-wrap gap-1">
                {draft.styleIds.slice(0, 4).map((chip) => (
                  <span key={chip} className="rounded-full bg-ink/8 px-2 py-0.5 text-[0.7rem]">
                    {chips.find((c) => c.id === chip)?.label ?? chip}
                  </span>
                ))}
              </p>
            )}
          </div>
        </div>
        {hints.length > 0 && (
          <ul className="grid gap-1 text-xs text-ink/60">
            {hints.map((h) => (
              <li key={h}>· {tr(h)}</li>
            ))}
          </ul>
        )}
      </Card>
    </aside>
  );

  const livePath = props.previewHref("en");
  const enStatus = statuses.en;
  const mainIntent = props.canPublish ? "publish:en" : "review:en";
  const mainLabel = props.canPublish ? tr("Publish") : tr("Submit for review");
  const showMain = enStatus !== "published" && !(enStatus === "review" && !props.canPublish);

  return (
    <div className="grid gap-6">
      {!props.persistent && (
        <p role="note" className="rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-900">
          {tr("Trips are not being saved permanently: the database is not connected.")}
        </p>
      )}

      {backup && (
        <div
          role="status"
          className="flex flex-wrap items-center gap-3 rounded-lg bg-sky-50 px-4 py-3 text-sm text-sky-900"
        >
          <span>{tr("Unsaved changes from an earlier session were found in this browser.")}</span>
          <button
            type="button"
            className={buttonClass("ghost")}
            onClick={() => {
              setDraft(backup);
              setBackup(null);
            }}
          >
            {tr("Restore them")}
          </button>
          <button type="button" className={buttonClass("ghost")} onClick={dropBackup}>
            {tr("Discard")}
          </button>
        </div>
      )}

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        {body}
        {preview}
      </div>

      {/* Saving posts the whole draft. The fields above are controlled by state and need no form. */}
      <form id="trip-form" action={action}>
        <input type="hidden" name="tripId" value={tripId} />
        <input type="hidden" name="tab" value={tab} />
        <input type="hidden" name="payload" value={JSON.stringify(draft)} />
      </form>

      <div className="sticky bottom-0 z-10 -mx-4 grid gap-2 border-t border-ink/10 bg-[#f7f4ee]/95 px-4 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] backdrop-blur sm:-mx-8 sm:px-8">
        <div className="flex flex-wrap items-center gap-2" aria-live="polite">
          {state.error ? (
            <span role="alert" className="text-sm font-semibold text-red-700">
              {state.error}
            </span>
          ) : enStatus === "published" ? (
            <Badge tone="ok">{tr("Live")}</Badge>
          ) : missingEn.length === 0 ? (
            <span className="text-sm font-semibold text-emerald-800">{tr("Ready to publish")}</span>
          ) : (
            <>
              <span className="text-sm text-ink/60">{tr("Still missing:")}</span>
              {missingEn.slice(0, 4).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => jump(item.anchor)}
                  className="rounded-full border border-amber-300 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-900 hover:bg-amber-100"
                >
                  {translateMissing(tr, item.text)}
                </button>
              ))}
              {missingEn.length > 4 && (
                <span className="text-xs text-ink/60">
                  +{tr("{n} more", { n: missingEn.length - 4 })}
                </span>
              )}
            </>
          )}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-sm">
            {dirty ? (
              <span className="text-amber-800">{tr("Unsaved changes")}</span>
            ) : (
              <span className="text-ink/60">{tr("All changes saved")}</span>
            )}
          </span>
          <div className="flex flex-wrap gap-2">
            {livePath ? (
              <a
                href={livePath}
                target="_blank"
                rel="noreferrer"
                title={dirty ? tr("Preview shows the last saved version") : undefined}
                className={buttonClass("ghost")}
              >
                {tr("Preview")}
              </a>
            ) : (
              <span
                className={cn(buttonClass("ghost"), "cursor-not-allowed opacity-50")}
                title={tr("Save first")}
              >
                {tr("Preview")}
              </span>
            )}
            <button
              type="submit"
              form="trip-form"
              name="intent"
              value="save"
              disabled={pending || !dirty}
              aria-busy={pending}
              className={buttonClass(showMain ? "ghost" : "primary")}
            >
              {pending ? tr("Saving…") : tripId === "new" ? tr("Save draft") : tr("Save")}
            </button>
            {showMain && (
              <button
                type="submit"
                form="trip-form"
                name="intent"
                value={mainIntent}
                disabled={pending || missingEn.length > 0}
                title={missingEn.length > 0 ? tr("Fill in the missing items first") : undefined}
                onClick={(e) => {
                  if (
                    props.canPublish &&
                    !window.confirm(
                      tr("Publish the English version? It goes live on the public site now."),
                    )
                  )
                    e.preventDefault();
                }}
                className={buttonClass()}
              >
                {mainLabel}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
