import type { Locale } from "@/i18n/config";
import { initialDraft, type PlannerDraft } from "@/components/planner/state";

// The quick request on a trip page asks only what the person can answer at once: when, who, and how to
// reach them. Everything the full planner would ask about the trip itself is already decided by the
// trip, so it is sent as "not decided / no preference" and the trip slug says what they want. These are
// values the lead schema already knows (duration and budget "unsure", interest "everything"); nothing
// is invented about the person.
export const quickDraft = (): PlannerDraft => ({
  ...initialDraft,
  interests: ["everything"],
  duration: "unsure",
  budget: "unsure",
});

/** The value of the "when" select ("" none, "undecided", "any", "season:x", "month:YYYY-MM") as draft fields. */
export function whenToDraft(value: string): Pick<PlannerDraft, "dateMode" | "flexibleWhen"> {
  if (value === "") return { dateMode: null, flexibleWhen: "" };
  if (value === "undecided") return { dateMode: "undecided", flexibleWhen: "" };
  return { dateMode: "flexible", flexibleWhen: value };
}

/** The next `count` months as "YYYY-MM", starting with the one `nowKey` ("YYYY-M") is in. */
export function nextMonths(nowKey: string, count = 12): string[] {
  const [year, month] = nowKey.split("-").map(Number);
  if (!year || !month) return [];
  return Array.from({ length: count }, (_, i) => {
    const date = new Date(year, month - 1 + i, 1);
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
  });
}

export type { Locale };
