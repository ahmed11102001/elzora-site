"use client";

import { useT } from "../i18n/client";
import { useId, useState } from "react";
import { CHIPS_MAX, CHIP_MAX, canonicalChips, type KnownChip } from "./chip-values";

// Free trip chips: type a name and press Enter (or a comma). Chips already in use are suggested.
export function ChipField({
  known,
  selected,
  onChange,
}: {
  known: KnownChip[];
  selected: string[];
  onChange: (next: string[]) => void;
}) {
  const tr = useT();
  const id = useId();
  const [text, setText] = useState("");
  const label = (value: string) => known.find((chip) => chip.id === value)?.label ?? value;

  const add = () => {
    if (text.trim() && selected.length < CHIPS_MAX)
      onChange(canonicalChips([...selected, text], known));
    setText("");
  };

  return (
    <div className="grid gap-2">
      <label htmlFor={id} className="text-sm font-semibold">
        {tr("Trip chips")}
      </label>
      {selected.length > 0 && (
        <ul className="flex flex-wrap gap-2">
          {selected.map((value) => (
            <li key={value}>
              <button
                type="button"
                onClick={() => onChange(selected.filter((v) => v !== value))}
                aria-label={tr("Remove {name}", { name: label(value) })}
                className="inline-flex min-h-9 items-center gap-2 rounded-full border border-ink/25 bg-white px-3 text-sm hover:border-red-700"
              >
                {label(value)}
                <span aria-hidden>×</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="flex gap-2">
        <input
          id={id}
          list={`${id}-suggestions`}
          value={text}
          maxLength={CHIP_MAX}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key !== "Enter" && e.key !== ",") return;
            e.preventDefault();
            add();
          }}
          onBlur={add}
          placeholder={tr("Type a chip, e.g. Honeymoon")}
          className="min-h-11 flex-1 rounded-lg border border-ink/25 bg-white px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-gold/60"
        />
        <button
          type="button"
          onClick={add}
          className="min-h-11 rounded-lg border border-ink/25 px-4 text-sm font-semibold"
        >
          {tr("Add")}
        </button>
      </div>
      <datalist id={`${id}-suggestions`}>
        {known
          .filter((chip) => !selected.includes(chip.id))
          .map((chip) => (
            <option key={chip.id} value={chip.label} />
          ))}
      </datalist>
      <p className="text-xs text-ink/65">
        {tr(
          "Press Enter to add. A new chip appears on the website, in both languages, once a trip with it is published.",
        )}
      </p>
    </div>
  );
}
