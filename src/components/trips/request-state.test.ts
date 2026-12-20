import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { validateDraft } from "@/components/planner/state";
import { nextMonths, quickDraft, whenToDraft } from "./request-state";

const filled = () => ({
  ...quickDraft(),
  ...whenToDraft("month:2099-01"),
  fullName: "Anna Meyer",
  email: "anna@example.com",
  country: "DE",
  consent: true,
});

describe("quick trip request", () => {
  it("is a valid lead with only when, who, contact and consent filled in", () => {
    // The date horizon is checked against the real clock, so use a month well inside it.
    const now = new Date();
    const month = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
    const errors = validateDraft({ ...filled(), ...whenToDraft(`month:${month}`) }, "en");
    assert.deepEqual(errors, {});
  });

  it("accepts 'not sure yet' as the date and needs one", () => {
    assert.deepEqual(validateDraft({ ...filled(), ...whenToDraft("undecided") }, "en"), {});
    assert.ok(validateDraft({ ...filled(), ...whenToDraft("") }, "en").dateMode);
  });

  it("still needs a name, an email, a country and the consent", () => {
    const errors = validateDraft({ ...quickDraft(), ...whenToDraft("undecided") }, "en");
    for (const field of ["fullName", "email", "country", "consent"]) {
      assert.ok(errors[field], field);
    }
  });

  it("asks for each child's age", () => {
    const errors = validateDraft(
      { ...filled(), ...whenToDraft("undecided"), children: 1, childrenAges: [null] },
      "en",
    );
    assert.ok(errors["childrenAges.0"] ?? errors.childrenAges);
  });
});

describe("nextMonths", () => {
  it("counts forward across the year end", () => {
    assert.deepEqual(nextMonths("2026-11", 4), ["2026-11", "2026-12", "2027-01", "2027-02"]);
  });
  it("returns nothing before the browser has told the month", () => {
    assert.deepEqual(nextMonths(""), []);
  });
});
