import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { applyAnswer, nextReviewAfterAnswer, pickRevisionWordIds } from "@/services/german/srs";
import { findDuplicateApplication } from "@/services/career/jobs";
import { isScheduleDue } from "@/services/career/scheduleWindow";
import { applyGrammarScore, pickGrammarTopic } from "@/services/german/curriculum";
import { buildDailyLesson } from "@/services/german/lessonBuilder";
import type { JobApplication } from "@/types/career";

describe("srs", () => {
  it("schedules sooner after incorrect answers", () => {
    const wrong = Date.parse(nextReviewAfterAnswer(false, 1, 1_000_000));
    const right = Date.parse(nextReviewAfterAnswer(true, 0, 1_000_000));
    assert.ok(wrong < right);
  });

  it("prioritises difficult words for revision", () => {
    const ids = pickRevisionWordIds(
      [
        {
          wordId: "a",
          status: "mastered",
          correctCount: 5,
          incorrectCount: 0,
          difficult: false,
          nextReviewAt: null,
          lastSeenAt: new Date().toISOString(),
          introducedOn: "2026-01-01",
        },
        {
          wordId: "b",
          status: "difficult",
          correctCount: 0,
          incorrectCount: 3,
          difficult: true,
          nextReviewAt: new Date(0).toISOString(),
          lastSeenAt: new Date(0).toISOString(),
          introducedOn: "2026-01-01",
        },
      ],
      1,
    );
    assert.equal(ids[0], "b");
  });

  it("applyAnswer marks difficult after misses", () => {
    const next = applyAnswer(undefined, "w1", false, "2026-12-07");
    assert.equal(next.incorrectCount, 1);
    assert.equal(next.status, "difficult");
  });
});

describe("jobs duplicate", () => {
  it("detects same company and title", () => {
    const apps = [
      {
        id: "1",
        company: "Acme",
        title: "Backend Engineer",
      },
    ] as JobApplication[];
    const dup = findDuplicateApplication(apps, " acme ", "backend engineer");
    assert.ok(dup);
  });
});

describe("schedule window", () => {
  it("matches Berlin weekday and time window", () => {
    // Monday 2026-12-07 09:05 Europe/Berlin (CET)
    const now = new Date("2026-12-07T08:05:00.000Z");
    assert.equal(
      isScheduleDue({
        time: "09:00",
        daysOfWeek: [1],
        timezone: "Europe/Berlin",
        now,
        windowMinutes: 15,
      }),
      true,
    );
  });
});

describe("lesson builder", () => {
  it("builds ten new words and a test", () => {
    const lesson = buildDailyLesson({
      dateKey: "2026-12-07",
      vocabProgress: [],
      grammarProgress: [],
    });
    assert.equal(lesson.newWords.length, 10);
    assert.ok(lesson.test.length >= 8);
    assert.ok(lesson.grammarTopic.id);
  });
});

describe("curriculum", () => {
  it("starts on pronouns and unlocks next after score", () => {
    const topic = pickGrammarTopic([]);
    assert.equal(topic.id, "pronouns");
    const next = applyGrammarScore([], "pronouns", 70);
    const unlocked = next.find((g) => g.topicId === "sein_haben");
    assert.equal(unlocked?.status, "available");
  });
});
