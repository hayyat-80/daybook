import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { parseNaturalLanguage } from "@/services/planner/parseNaturalLanguage";

describe("parseNaturalLanguage", () => {
  const now = new Date("2026-12-07T10:00:00+01:00");

  it("parses tomorrow morning appointment with location", () => {
    const parsed = parseNaturalLanguage(
      "Tomorrow at 9 AM, visit the Bürgeramt in Chemnitz",
      { now, timezone: "Europe/Berlin" },
    );
    assert.equal(parsed.date, "2026-12-08");
    assert.equal(parsed.startTime, "09:00");
    assert.equal(parsed.categoryKey, "appointments");
    assert.match(parsed.title, /Bürgeramt|Visit|visit/i);
  });

  it("parses German study with duration and recurrence", () => {
    const parsed = parseNaturalLanguage("Study German for one hour every morning", {
      now,
      timezone: "Europe/Berlin",
    });
    assert.equal(parsed.categoryKey, "german");
    assert.equal(parsed.durationMinutes, 60);
    assert.equal(parsed.recurrence.kind, "daily");
  });

  it("parses job applications for tomorrow", () => {
    const parsed = parseNaturalLanguage("Apply for three backend developer jobs tomorrow", {
      now,
      timezone: "Europe/Berlin",
    });
    assert.equal(parsed.date, "2026-12-08");
    assert.equal(parsed.categoryKey, "job_applications");
  });

  it("parses university deadline by Friday", () => {
    const parsed = parseNaturalLanguage("Complete my university assignment by Friday", {
      now,
      timezone: "Europe/Berlin",
    });
    assert.equal(parsed.categoryKey, "university");
    assert.ok(parsed.date);
  });
});
