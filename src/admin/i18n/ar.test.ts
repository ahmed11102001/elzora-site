import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { AR } from "./ar";
import { translate } from "./translate";
import { ERRORS, NOTICES } from "../trips/messages";
import { STATE_LABEL } from "../trips/model";

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return files(path);
    return /\.(ts|tsx)$/.test(name) && !/\.test\.ts$/.test(name) && !path.endsWith("i18n/ar.ts")
      ? [path]
      : [];
  });
}

const CALL = /\b(?:t|tr)\(\s*"((?:[^"\\]|\\.)*)"/g;

test('every t("…") text in the dashboard has an Arabic entry', () => {
  const missing = new Set<string>();
  for (const file of [...files("src/admin"), ...files("src/app/admin")]) {
    for (const match of readFileSync(file, "utf8").matchAll(CALL)) {
      const key = match[1].replace(/\\"/g, '"');
      if (!(key in AR)) missing.add(key);
    }
  }
  assert.deepEqual([...missing], []);
});

test("texts kept in data tables have an Arabic entry too", () => {
  const data = [...Object.values(NOTICES), ...Object.values(ERRORS), ...Object.values(STATE_LABEL)];
  assert.deepEqual(
    data.filter((text) => !(text in AR)),
    [],
  );
});

test("Arabic entries are not empty and keep the same {placeholders} as the English text", () => {
  for (const [en, ar] of Object.entries(AR)) {
    assert.ok(ar.trim().length > 0, `empty: ${en}`);
    const holes = (text: string) => [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
    assert.deepEqual(holes(ar), holes(en), `placeholders differ: ${en}`);
  }
});

test("translate fills values and falls back to English for unknown text", () => {
  assert.equal(translate("en", "{n} days", { n: 3 }), "3 days");
  assert.equal(translate("ar", "{n} days", { n: 3 }), "3 أيام");
  assert.equal(translate("ar", "Not in the dictionary"), "Not in the dictionary");
});
