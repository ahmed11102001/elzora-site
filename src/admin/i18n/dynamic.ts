import type { T } from "./translate";

// Texts that are built at run time (the "still missing" list and the publish checklist) are written in
// English by pure functions. These put them into the dashboard's language; unknown text stays English.

export function translateMissing(tr: T, text: string): string {
  const german = text.endsWith(" (German)");
  const base = german ? text.slice(0, -" (German)".length) : text;
  const day = /^Day (\d+) needs a title and a text$/.exec(base);
  const out = day ? tr("Day {n} needs a title and a text", { n: day[1] }) : tr(base);
  return german ? `${out} ${tr("(German)")}` : out;
}

export function translateIssue(tr: T, message: string): string {
  const match = /^(English|German): (.*)$/.exec(message);
  return match ? `${tr(match[1])}: ${tr(match[2])}` : tr(message);
}
