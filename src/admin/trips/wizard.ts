// The steps of the trip editor (7.11) and which step each checklist item belongs to. Pure, so it can be
// tested and used by both the server page and the client editor.
import type { Issue } from "./readiness";
import type { Locale } from "./model";

export const STEPS = [
  { id: "basics", label: "Basics", hint: "Duration, styles, destinations and the English text." },
  { id: "photos", label: "Photos", hint: "Main image, gallery and alt text." },
  { id: "program", label: "Program", hint: "The English day-by-day itinerary." },
  { id: "pricing", label: "Prices & inclusions", hint: "Price, budget and what is included." },
  { id: "german", label: "German", hint: "The German version. Optional until you want it live." },
  { id: "seo", label: "SEO", hint: "Address, search title and description." },
  { id: "review", label: "Review & publish", hint: "Checklist, status and publishing." },
] as const;

export type StepId = (typeof STEPS)[number]["id"];

export const stepIds = STEPS.map((s) => s.id) as StepId[];

export const parseStep = (value: unknown): StepId | null =>
  typeof value === "string" && (stepIds as string[]).includes(value) ? (value as StepId) : null;

export const nextStep = (step: StepId): StepId =>
  stepIds[Math.min(stepIds.indexOf(step) + 1, stepIds.length - 1)];
export const previousStep = (step: StepId): StepId =>
  stepIds[Math.max(stepIds.indexOf(step) - 1, 0)];

/** The step where an issue is fixed. Items about the English or German text go to that language's step. */
export function stepForIssue(issue: Pick<Issue, "field" | "locale">): StepId {
  const german = issue.locale === "de";
  switch (issue.field) {
    case "durationDays":
    case "styleIds":
    case "destinationIds":
      return "basics";
    case "title":
    case "summary":
    case "description":
      return german ? "german" : "basics";
    case "mainImage":
    case "gallery":
      return "photos";
    case "itinerary":
      return german ? "german" : "program";
    case "priceFromEUR":
    case "budgetCategory":
      return "pricing";
    case "translation":
      return "german";
    case "slug":
    case "metaTitle":
    case "metaDescription":
    case "noindex":
      return "seo";
    default:
      return "review";
  }
}

export type StepIssues = Record<StepId, { blockers: Issue[]; warnings: Issue[] }>;

/** Groups the checklist (blockers and warnings of every language) by step. Duplicates are dropped. */
export function groupIssues(
  results: Partial<Record<Locale, { blockers: Issue[]; warnings: Issue[] }>>,
): StepIssues {
  const grouped = Object.fromEntries(
    stepIds.map((id) => [id, { blockers: [] as Issue[], warnings: [] as Issue[] }]),
  ) as StepIssues;
  const seen = new Set<string>();
  for (const result of Object.values(results)) {
    if (!result) continue;
    for (const kind of ["blockers", "warnings"] as const) {
      for (const issue of result[kind]) {
        const key = `${kind}|${issue.message}`;
        if (seen.has(key)) continue;
        seen.add(key);
        grouped[stepForIssue(issue)][kind].push(issue);
      }
    }
  }
  return grouped;
}
