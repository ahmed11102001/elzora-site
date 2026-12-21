// Turns what the editor typed into the values stored on a trip. Pure, shared by the editor and the save action.

export const CHIP_MAX = 30;
export const CHIPS_MAX = 12;

export const cleanChip = (value: string) =>
  value
    .normalize("NFC")
    .replace(/\p{Cc}/gu, " ")
    .replace(/\s+/gu, " ")
    .trim();

const key = (value: string) => cleanChip(value).toLocaleLowerCase("en");

export type KnownChip = { id: string; label: string; alsoKnownAs?: string[] };

/**
 * The same chip written differently ("nile cruise", "Nile Cruise") becomes one value: the built-in id, or
 * the spelling already in use. Empty entries and repeats are dropped.
 */
export function canonicalChips(input: string[], known: KnownChip[]): string[] {
  const byKey = new Map<string, string>();
  for (const chip of known)
    for (const name of [chip.id, chip.label, ...(chip.alsoKnownAs ?? [])])
      if (!byKey.has(key(name))) byKey.set(key(name), chip.id);

  const out: string[] = [];
  for (const raw of input) {
    const value = byKey.get(key(raw)) ?? cleanChip(raw);
    if (value && !out.some((v) => key(v) === key(value))) out.push(value);
  }
  return out;
}
