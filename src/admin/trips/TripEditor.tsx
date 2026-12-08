"use client";

import { useActionState, useEffect, useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { Badge, Card, buttonClass } from "../ui/primitives";
import { AreaField, CheckField, InputField, SelectField } from "../ui/fields";
import { PhotoUploader, type SupabasePublic } from "../media/PhotoUploader";
import { saveTrip, type SaveState } from "./actions";
import { photoThumb, type PhotoOption } from "./taxonomy";
import { LIMITS, SEO_GUIDE, emptyDay, emptyTranslation } from "./constants";
import {
  dayGap,
  duplicateDay,
  matchDays,
  moveItem,
  slugify,
  startFromEnglish,
} from "./editor-helpers";
import { STEPS, nextStep, previousStep, type StepId, type StepIssues } from "./wizard";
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
  tripId: string;
  initial: TripDraft;
  statuses: Record<Locale, TripStatus | null>;
  initialTab: Locale;
  initialStep: StepId;
  /** Checklist of the saved version, grouped by step. */
  issues: StepIssues;
  /** The status and publishing panel (server rendered: its buttons are forms of their own). */
  review: ReactNode;
  styles: Option[];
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
  const chosen = photos.find((p) => p.id === value);
  return (
    <div className="grid gap-2">
      <SelectField id={id} label={label} value={value} onChange={(e) => onChange(e.target.value)}>
        {allowNone && <option value="">None</option>}
        {!allowNone && value === "" && <option value="">Choose a photo…</option>}
        {photos.map((photo) => (
          <option key={photo.id} value={photo.id}>
            {photo.id}
            {photo.licensed ? "" : " (licence not confirmed)"}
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
          <span>
            {chosen.credit}
            {!chosen.licensed && <Badge tone="warn">Licence not confirmed</Badge>}
          </span>
        </div>
      )}
    </div>
  );
}

export function TripEditor(props: TripEditorProps) {
  const { tripId, initial, statuses, styles, destinations, budgetCategories } = props;
  const [photos, setPhotos] = useState<PhotoOption[]>(props.photos);
  const [draft, setDraft] = useState<TripDraft>(initial);
  const [step, setStep] = useState<StepId>(props.initialStep);
  const [tab, setTab] = useState<Locale>(props.initialTab); // language shown in the SEO step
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

  const setGallery = (gallery: MediaRef[]) => patch({ gallery });
  const mainAlt = draft.mainImage?.alt ?? { en: "", de: "" };

  const lengthTone = (len: number, guide: { min: number; max: number }) =>
    len === 0
      ? "text-ink/55"
      : len < guide.min || len > guide.max
        ? "text-amber-800"
        : "text-emerald-800";

  const missing = (locale: Locale) => (
    <div className="grid gap-3 rounded-xl border border-dashed border-ink/25 p-5">
      <p className="text-sm text-ink/70">
        There is no {LANGUAGE[locale]} translation yet. The trip stays English-only until you add
        one and publish it.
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
          Add {LANGUAGE[locale]} translation
        </button>
      </div>
    </div>
  );

  const textFields = (locale: Locale) => {
    const t = draft.translations[locale];
    if (!t) return missing(locale);
    return (
      <div className="grid gap-5">
        <InputField
          id={`title-${locale}`}
          label={`Title (${LANGUAGE[locale]})`}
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
        <InputField
          id={`subtitle-${locale}`}
          label="Subtitle"
          value={t.subtitle}
          maxLength={LIMITS.subtitle}
          counter={count(t.subtitle, LIMITS.subtitle)}
          onChange={(e) => patchT(locale, { subtitle: e.target.value })}
        />
        <AreaField
          id={`summary-${locale}`}
          label="Summary"
          hint="Shown on trip cards and in the trip header."
          rows={3}
          value={t.summary}
          maxLength={LIMITS.summary}
          counter={count(t.summary, LIMITS.summary)}
          onChange={(e) => patchT(locale, { summary: e.target.value })}
        />
        <AreaField
          id={`description-${locale}`}
          label="Description"
          rows={8}
          value={t.description}
          maxLength={LIMITS.description}
          counter={count(t.description, LIMITS.description)}
          onChange={(e) => patchT(locale, { description: e.target.value })}
        />
        <AreaField
          id={`highlights-${locale}`}
          label="Highlights"
          hint="One per line."
          rows={5}
          value={toLines(t.highlights)}
          onChange={(e) => patchT(locale, { highlights: fromLines(e.target.value) })}
        />
      </div>
    );
  };

  const inclusionFields = (locale: Locale) => {
    const t = draft.translations[locale];
    if (!t) return missing(locale);
    return (
      <div className="grid gap-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <AreaField
            id={`inclusions-${locale}`}
            label="Included"
            hint="One per line. Leave empty until the real program is confirmed."
            rows={5}
            value={toLines(t.inclusions)}
            onChange={(e) => patchT(locale, { inclusions: fromLines(e.target.value) })}
          />
          <AreaField
            id={`exclusions-${locale}`}
            label="Not included"
            hint="One per line."
            rows={5}
            value={toLines(t.exclusions)}
            onChange={(e) => patchT(locale, { exclusions: fromLines(e.target.value) })}
          />
        </div>
        <InputField
          id={`priceNote-${locale}`}
          label="Price note"
          hint="For example “per person, based on two travelers”. Only with a confirmed price."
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
            Day-by-day itinerary ({days.length}
            {draft.flexibleDuration ? "" : ` of ${draft.durationDays}`})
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
              Copy day structure from English
            </button>
          )}
        </div>
        {!draft.flexibleDuration && dayGap(days, draft.durationDays) !== 0 && (
          <div className="flex flex-wrap items-center gap-3 rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-900">
            <span>
              The duration is {draft.durationDays} days and this itinerary has {days.length}.
            </span>
            <button
              type="button"
              className={buttonClass("ghost")}
              onClick={() => setDays(locale, matchDays(days, draft.durationDays))}
            >
              Match the duration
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
                title="Drag to reorder the day"
                aria-hidden
                className="cursor-grab text-lg leading-none text-ink/40 select-none"
              >
                ⠿
              </span>
              Day {day.dayNumber}
            </p>
            <InputField
              id={`day-${locale}-${index}-title`}
              label="Title"
              value={day.title}
              maxLength={LIMITS.dayTitle}
              onChange={(e) => patchDay(locale, index, { title: e.target.value })}
            />
            <AreaField
              id={`day-${locale}-${index}-description`}
              label="Description"
              rows={3}
              value={day.description}
              maxLength={LIMITS.dayDescription}
              onChange={(e) => patchDay(locale, index, { description: e.target.value })}
            />
            <div className="grid gap-3 sm:grid-cols-2">
              <SelectField
                id={`day-${locale}-${index}-destination`}
                label="Destination"
                value={day.destinationId}
                onChange={(e) => patchDay(locale, index, { destinationId: e.target.value })}
              >
                <option value="">None</option>
                {destinations.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.label}
                  </option>
                ))}
              </SelectField>
              <AreaField
                id={`day-${locale}-${index}-highlights`}
                label="Day highlights (optional)"
                hint="One per line."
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
                Move up
              </button>
              <button
                type="button"
                className={buttonClass("ghost")}
                disabled={index === days.length - 1}
                onClick={() => moveDay(locale, index, 1)}
              >
                Move down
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
                Remove day
              </button>
              <button
                type="button"
                className={buttonClass("ghost")}
                disabled={days.length >= LIMITS.days}
                onClick={() => setDays(locale, duplicateDay(days, index))}
              >
                Duplicate day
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
            Add day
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
          Search appearance ({LANGUAGE[locale]})
        </h3>
        <InputField
          id={`slug-${locale}`}
          label="URL slug"
          hint={`Public address: ${PATH_PREFIX[locale]}${t.slug || "your-slug"}. Each language has its own slug. ${
            slugLocked
              ? "This page is live, so the slug is locked."
              : "Changing the slug of a live page creates a redirect."
          }`}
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
              Change the slug anyway (visitors are redirected)
            </button>
          </div>
        )}
        <InputField
          id={`metaTitle-${locale}`}
          label="SEO title"
          value={t.metaTitle}
          maxLength={LIMITS.metaTitle}
          counter={`${titleLen} (aim for ${SEO_GUIDE.title.min}–${SEO_GUIDE.title.max})`}
          onChange={(e) => patchT(locale, { metaTitle: e.target.value })}
        />
        <AreaField
          id={`metaDescription-${locale}`}
          label="SEO description"
          rows={3}
          value={t.metaDescription}
          maxLength={LIMITS.metaDescription}
          counter={`${descLen} (aim for ${SEO_GUIDE.description.min}–${SEO_GUIDE.description.max})`}
          onChange={(e) => patchT(locale, { metaDescription: e.target.value })}
        />
        <p className="-mt-2 text-xs">
          <span className={lengthTone(titleLen, SEO_GUIDE.title)}>Title length</span> ·{" "}
          <span className={lengthTone(descLen, SEO_GUIDE.description)}>Description length</span>{" "}
          <span className="text-ink/55">(guidance only, it never blocks saving)</span>
        </p>
        <PhotoPicker
          id={`ogImage-${locale}`}
          label="Social sharing image (Open Graph)"
          photos={photos}
          allowNone
          value={t.ogImage}
          onChange={(ogImage) =>
            patchT(locale, { ogImage: ogImage as TranslationDraft["ogImage"] })
          }
        />
        <InputField
          id={`canonical-${locale}`}
          label="Canonical address override"
          hint="Almost always empty. Only for a page whose content lives on another address."
          value={t.canonicalOverride}
          maxLength={LIMITS.canonical}
          inputMode="url"
          onChange={(e) => patchT(locale, { canonicalOverride: e.target.value })}
        />
        <CheckField
          id={`noindex-${locale}`}
          label="Hide this page from search engines (noindex)"
          checked={t.noindex}
          onChange={(e) => patchT(locale, { noindex: e.target.checked })}
        />
        <div
          aria-label="Search result preview"
          className="rounded-xl border border-ink/10 bg-[#f7f4ee] p-4"
        >
          <p className="text-xs text-ink/55">Preview</p>
          <p className="mt-1 truncate text-lg text-[#1a0dab]">
            {t.metaTitle || t.title || "Page title"}
          </p>
          <p className="truncate text-sm text-emerald-800">
            {PATH_PREFIX[locale]}
            {t.slug || "your-slug"}
          </p>
          <p className="mt-0.5 line-clamp-2 text-sm text-ink/75">
            {t.metaDescription || t.summary || "The description search engines may show."}
          </p>
        </div>
      </section>
    );
  };

  const index = STEPS.findIndex((s) => s.id === step);
  const current = STEPS[index];
  const stepIssues = props.issues[step];
  const blockerCount = (id: StepId) => props.issues[id].blockers.length;
  const last = step === "review";

  const removeDe = () => (
    <>
      {draft.translations.de && statuses.de === "draft" && (
        <div>
          <button
            type="button"
            className={buttonClass("ghost")}
            onClick={() =>
              setDraft((d) => ({ ...d, translations: { ...d.translations, de: null } }))
            }
          >
            Remove German translation
          </button>
        </div>
      )}
    </>
  );

  const body = (() => {
    switch (step) {
      case "basics":
        return (
          <Card className="grid gap-5">
            <h2 className="font-display text-2xl font-semibold">Basics</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <InputField
                id="durationDays"
                label="Duration (days)"
                type="number"
                inputMode="numeric"
                min={1}
                max={90}
                value={draft.durationDays}
                onChange={(e) => patch({ durationDays: Number(e.target.value) || 0 })}
              />
            </div>
            <CheckField
              id="flexibleDuration"
              label="Flexible duration"
              hint="The itinerary may have a different number of days than the duration above."
              checked={draft.flexibleDuration}
              onChange={(e) => patch({ flexibleDuration: e.target.checked })}
            />
            <CheckGroup
              legend="Trip styles"
              options={styles}
              selected={draft.styleIds}
              onChange={(styleIds) => patch({ styleIds })}
            />
            <CheckGroup
              legend="Destinations"
              options={destinations}
              selected={draft.destinationIds}
              onChange={(destinationIds) => patch({ destinationIds })}
            />
            <p className="rounded-lg bg-ink/5 px-4 py-3 text-sm text-ink/70">
              The order of trips and the three “featured on the home page” slots are set on the{" "}
              <Link href="/trips" className="font-semibold underline underline-offset-4">
                Trips page
              </Link>
              , by dragging.
            </p>
            <h3 className="font-display text-xl font-semibold">English text</h3>
            {textFields("en")}
          </Card>
        );
      case "photos":
        return (
          <Card className="grid gap-5">
            <h2 className="font-display text-2xl font-semibold">Images</h2>
            <p className="-mt-3 text-sm text-ink/65">
              Choose from the photo library or upload a new photo. Every published image needs alt
              text in each language.
            </p>
            <PhotoUploader
              supabase={props.upload.supabase}
              enabled={props.upload.enabled}
              onUploaded={(photo) => setPhotos((list) => [photo, ...list])}
            />
            <PhotoPicker
              id="mainImage"
              label="Main image"
              photos={photos}
              allowNone
              value={draft.mainImage?.photoId ?? ""}
              onChange={(photoId) =>
                patch({
                  mainImage: photoId
                    ? {
                        photoId: photoId as MediaRef["photoId"],
                        alt: draft.mainImage?.alt ??
                          photos.find((p) => p.id === photoId)?.alt ?? { en: "", de: "" },
                      }
                    : null,
                })
              }
            />
            {draft.mainImage && (
              <div className="grid gap-4 sm:grid-cols-2">
                {(["en", "de"] as const).map((locale) => (
                  <InputField
                    key={locale}
                    id={`mainAlt-${locale}`}
                    label={`Main image alt text (${LANGUAGE[locale]})`}
                    value={mainAlt[locale]}
                    maxLength={LIMITS.alt}
                    counter={count(mainAlt[locale], LIMITS.alt)}
                    onChange={(e) =>
                      patch({
                        mainImage: draft.mainImage
                          ? { ...draft.mainImage, alt: { ...mainAlt, [locale]: e.target.value } }
                          : null,
                      })
                    }
                  />
                ))}
              </div>
            )}

            <div className="grid gap-4">
              <h3 className="text-sm font-semibold">
                Gallery ({draft.gallery.length}/{LIMITS.gallery})
              </h3>
              {draft.gallery.map((item, index) => (
                <div key={index} className="grid gap-3 rounded-xl border border-ink/10 p-4">
                  <PhotoPicker
                    id={`gallery-${index}`}
                    label={`Gallery image ${index + 1}`}
                    photos={photos}
                    allowNone={false}
                    value={item.photoId}
                    onChange={(photoId) =>
                      setGallery(
                        draft.gallery.map((g, i) =>
                          i === index ? { ...g, photoId: photoId as MediaRef["photoId"] } : g,
                        ),
                      )
                    }
                  />
                  <div className="grid gap-3 sm:grid-cols-2">
                    {(["en", "de"] as const).map((locale) => (
                      <InputField
                        key={locale}
                        id={`gallery-${index}-alt-${locale}`}
                        label={`Alt text (${LANGUAGE[locale]})`}
                        value={item.alt[locale]}
                        maxLength={LIMITS.alt}
                        onChange={(e) =>
                          setGallery(
                            draft.gallery.map((g, i) =>
                              i === index
                                ? { ...g, alt: { ...g.alt, [locale]: e.target.value } }
                                : g,
                            ),
                          )
                        }
                      />
                    ))}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      className={buttonClass("ghost")}
                      disabled={index === 0}
                      onClick={() => {
                        const list = [...draft.gallery];
                        [list[index - 1], list[index]] = [list[index], list[index - 1]];
                        setGallery(list);
                      }}
                    >
                      Move up
                    </button>
                    <button
                      type="button"
                      className={buttonClass("ghost")}
                      onClick={() => setGallery(draft.gallery.filter((_, i) => i !== index))}
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ))}
              <div>
                <button
                  type="button"
                  className={buttonClass("ghost")}
                  disabled={draft.gallery.length >= LIMITS.gallery || photos.length === 0}
                  onClick={() =>
                    setGallery([
                      ...draft.gallery,
                      { photoId: photos[0].id as MediaRef["photoId"], alt: { en: "", de: "" } },
                    ])
                  }
                >
                  Add gallery image
                </button>
              </div>
            </div>
          </Card>
        );
      case "program":
        return (
          <Card className="grid gap-5">
            <h2 className="font-display text-2xl font-semibold">Program</h2>
            {itinerary("en")}
          </Card>
        );
      case "pricing":
        return (
          <Card className="grid gap-5">
            <h2 className="font-display text-2xl font-semibold">Prices &amp; inclusions</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <InputField
                id="priceFromEUR"
                label="Price from (EUR)"
                type="number"
                inputMode="decimal"
                min={0}
                value={draft.priceFromEUR ?? ""}
                hint="Leave empty until the price is confirmed."
                onChange={(e) =>
                  patch({ priceFromEUR: e.target.value === "" ? null : Number(e.target.value) })
                }
              />
              <SelectField
                id="budgetCategory"
                label="Budget category"
                value={draft.budgetCategory}
                onChange={(e) => patch({ budgetCategory: e.target.value as BudgetCategory | "" })}
              >
                <option value="">Not set</option>
                {budgetCategories.map((b) => (
                  <option key={b} value={b}>
                    {BUDGET_LABEL[b] ?? b}
                  </option>
                ))}
              </SelectField>
            </div>
            <h3 className="font-display text-xl font-semibold">English</h3>
            {inclusionFields("en")}
          </Card>
        );
      case "german":
        return (
          <Card className="grid gap-6">
            <h2 className="font-display text-2xl font-semibold">German</h2>
            {draft.translations.de ? (
              <>
                <div className="flex flex-wrap items-center gap-3 rounded-lg bg-ink/5 px-4 py-3 text-sm text-ink/75">
                  <span>
                    Start from the English version: empty German fields are filled with the English
                    text to translate. Nothing you already wrote is replaced.
                  </span>
                  <button
                    type="button"
                    className={buttonClass("ghost")}
                    onClick={() =>
                      draft.translations.de &&
                      patchT("de", startFromEnglish(draft.translations.en, draft.translations.de))
                    }
                  >
                    Copy English as a starting point
                  </button>
                </div>
                {textFields("de")}
                {inclusionFields("de")}
                {itinerary("de")}
                {removeDe()}
              </>
            ) : (
              missing("de")
            )}
          </Card>
        );
      case "seo":
        return (
          <Card className="grid gap-5">
            <h2 className="font-display text-2xl font-semibold">SEO</h2>
            <div role="tablist" aria-label="Language" className="flex flex-wrap gap-2">
              {(["en", "de"] as const).map((locale) => {
                const status = statuses[locale];
                const exists = draft.translations[locale] !== null;
                return (
                  <button
                    key={locale}
                    type="button"
                    role="locale"
                    id={`locale-${locale}`}
                    aria-selected={tab === locale}
                    aria-controls="seo-panel"
                    onClick={() => setTab(locale)}
                    className={cn(
                      "inline-flex min-h-11 items-center gap-2 rounded-lg border px-4 text-sm font-semibold",
                      tab === locale
                        ? "border-ink bg-ink text-sand"
                        : "border-ink/25 bg-white text-ink",
                    )}
                  >
                    {LANGUAGE[locale]}
                    {exists && status ? (
                      <Badge tone={STATUS_TONE[status]}>{STATUS_LABEL[status]}</Badge>
                    ) : (
                      <Badge tone="soon">{exists ? "New" : "Not added"}</Badge>
                    )}
                  </button>
                );
              })}
            </div>
            <div
              id="seo-panel"
              role="tabpanel"
              aria-labelledby={`tab-${tab}`}
              className="grid gap-5"
            >
              {seoFields(tab)}
            </div>
          </Card>
        );
      default:
        return null;
    }
  })();

  const previewLocale: Locale = step === "german" ? "de" : step === "seo" ? tab : "en";
  const pt = draft.translations[previewLocale] ?? draft.translations.en;
  const cover = draft.mainImage?.photoId ? photoThumb(draft.mainImage.photoId) : "";
  const preview = (
    <Card className="grid gap-3">
      <h2 className="font-display text-lg font-semibold">
        Trip card preview ({previewLocale.toUpperCase()})
      </h2>
      <div className="overflow-hidden rounded-xl border border-ink/10 bg-white">
        {cover ? (
          // eslint-disable-next-line @next/next/no-img-element -- admin preview
          <img src={cover} alt="" className="h-36 w-full object-cover" />
        ) : (
          <div className="flex h-36 items-center justify-center bg-ink/10 text-xs text-ink/50">
            No main image yet
          </div>
        )}
        <div className="grid gap-1 p-3">
          <p className="font-display text-lg leading-tight font-semibold">
            {pt.title || "Trip title"}
          </p>
          {pt.subtitle && <p className="text-sm text-ink/65">{pt.subtitle}</p>}
          <p className="line-clamp-3 text-sm text-ink/75">{pt.summary || "The short summary."}</p>
          <p className="mt-1 text-xs font-semibold text-ink/70">
            {draft.durationDays || "?"} days
            {draft.priceFromEUR !== null && ` · from €${draft.priceFromEUR}`}
          </p>
        </div>
      </div>
    </Card>
  );

  const checklist = !last && (
    <aside aria-label="Checklist for this step" className="grid content-start gap-3">
      {preview}
      <Card className="grid gap-3">
        <h2 className="font-display text-lg font-semibold">Checklist</h2>
        {stepIssues.blockers.length === 0 && stepIssues.warnings.length === 0 ? (
          <p className="text-sm text-emerald-800">Nothing is missing in this step.</p>
        ) : (
          <>
            {stepIssues.blockers.length > 0 && (
              <div>
                <p className="mb-1 text-xs font-semibold tracking-wide text-red-800 uppercase">
                  Needed to publish
                </p>
                <ul className="grid gap-1.5 text-sm text-ink/85">
                  {stepIssues.blockers.map((issue) => (
                    <li key={issue.message}>• {issue.message}</li>
                  ))}
                </ul>
              </div>
            )}
            {stepIssues.warnings.length > 0 && (
              <div>
                <p className="mb-1 text-xs font-semibold tracking-wide text-amber-800 uppercase">
                  Worth a look
                </p>
                <ul className="grid gap-1.5 text-sm text-ink/80">
                  {stepIssues.warnings.map((issue) => (
                    <li key={issue.message}>• {issue.message}</li>
                  ))}
                </ul>
              </div>
            )}
          </>
        )}
        <p className="text-xs text-ink/55">
          {dirty
            ? "You have unsaved changes. Save to refresh this list."
            : "Based on the saved version."}
        </p>
      </Card>
    </aside>
  );

  return (
    <div className="grid gap-6">
      {!props.persistent && (
        <p role="note" className="rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-900">
          Preview storage: changes are kept in the server’s memory and can disappear when the server
          restarts. Permanent storage arrives with the database step (7.4C).
        </p>
      )}

      {backup && (
        <div
          role="status"
          className="flex flex-wrap items-center gap-3 rounded-lg bg-sky-50 px-4 py-3 text-sm text-sky-900"
        >
          <span>Unsaved changes from an earlier session were found in this browser.</span>
          <button
            type="button"
            className={buttonClass("ghost")}
            onClick={() => {
              setDraft(backup);
              setBackup(null);
            }}
          >
            Restore them
          </button>
          <button type="button" className={buttonClass("ghost")} onClick={dropBackup}>
            Discard
          </button>
        </div>
      )}

      <nav aria-label="Trip steps">
        <ol className="flex flex-wrap gap-2">
          {STEPS.map((s, i) => {
            const count = blockerCount(s.id);
            const optionalEmpty = s.id === "german" && !draft.translations.de;
            return (
              <li key={s.id}>
                <button
                  type="button"
                  aria-current={s.id === step ? "step" : undefined}
                  onClick={() => setStep(s.id)}
                  className={cn(
                    "inline-flex min-h-11 items-center gap-2 rounded-lg border px-3 text-sm font-semibold",
                    s.id === step
                      ? "border-ink bg-ink text-sand"
                      : "border-ink/25 bg-white text-ink",
                  )}
                >
                  <span aria-hidden className="text-xs opacity-70">
                    {i + 1}
                  </span>
                  {s.label}
                  {s.id !== "review" &&
                    (optionalEmpty ? (
                      <Badge tone="soon">Optional</Badge>
                    ) : count > 0 ? (
                      <Badge tone="warn">
                        {count}
                        <span className="sr-only"> to do</span>
                      </Badge>
                    ) : (
                      <span aria-label="complete" className="text-emerald-700">
                        ✓
                      </span>
                    ))}
                </button>
              </li>
            );
          })}
        </ol>
        <p className="mt-2 text-sm text-ink/65">{current.hint}</p>
      </nav>

      {last ? (
        <>
          {dirty && (
            <p role="note" className="rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-900">
              You have unsaved changes. Status changes and the checklist use the saved version, so
              save first.
            </p>
          )}
          {props.review}
        </>
      ) : (
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <div className="grid gap-4">{body}</div>
          {checklist}
        </div>
      )}

      <div className="flex flex-wrap justify-between gap-2">
        <button
          type="button"
          className={buttonClass("ghost")}
          disabled={index === 0}
          onClick={() => setStep(previousStep(step))}
        >
          Back
        </button>
        {!last && (
          <button
            type="button"
            className={buttonClass("ghost")}
            onClick={() => setStep(nextStep(step))}
          >
            Next: {STEPS[index + 1].label}
          </button>
        )}
      </div>

      {/* Saving posts the whole draft. The fields above are controlled by state and need no form. */}
      <form id="trip-form" action={action}>
        <input type="hidden" name="tripId" value={tripId} />
        <input type="hidden" name="tab" value={tab} />
        <input type="hidden" name="step" value={step} />
        <input type="hidden" name="payload" value={JSON.stringify(draft)} />
      </form>

      <div className="sticky bottom-0 z-10 -mx-4 flex flex-wrap items-center justify-between gap-3 border-t border-ink/10 bg-[#f7f4ee]/95 px-4 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] backdrop-blur sm:-mx-8 sm:px-8">
        <div aria-live="polite" className="text-sm">
          {state.error ? (
            <span role="alert" className="text-red-700">
              {state.error}
            </span>
          ) : dirty ? (
            <span className="text-amber-800">Unsaved changes</span>
          ) : (
            <span className="text-ink/60">All changes saved</span>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="submit"
            form="trip-form"
            disabled={pending || !dirty}
            aria-busy={pending}
            className={buttonClass(last ? "primary" : "ghost")}
          >
            {pending ? "Saving…" : "Save changes"}
          </button>
          {!last && (
            <button
              type="submit"
              form="trip-form"
              name="advance"
              value="1"
              disabled={pending}
              className={buttonClass()}
            >
              {dirty ? "Save and continue" : "Continue"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
