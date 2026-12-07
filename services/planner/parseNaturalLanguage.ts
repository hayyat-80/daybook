import dayjs from "dayjs";
import customParseFormat from "dayjs/plugin/customParseFormat";
import utc from "dayjs/plugin/utc";
import timezone from "dayjs/plugin/timezone";

import { createId } from "@/services/timetable/recurrence";
import type {
  ParsedPlannerInput,
  PlannerPriority,
  PlannerRecurrence,
  PlannerReminder,
} from "@/types/planner";

dayjs.extend(customParseFormat);
dayjs.extend(utc);
dayjs.extend(timezone);

const DEFAULT_TZ = "Europe/Berlin";

const CATEGORY_HINTS: { key: string; patterns: RegExp }[] = [
  { key: "university", patterns: /\b(university|assignment|exam|lecture|seminar|thesis|hausarbeit|prüfung|vorlesung)\b/i },
  { key: "german", patterns: /\b(german|deutsch|vocabulary|vokabel|a1|a2|b1|b2|c1)\b/i },
  { key: "job_applications", patterns: /\b(job|jobs|apply|application|bewerbung|recruiter|cv|resume)\b/i },
  { key: "career", patterns: /\b(interview|portfolio|leetcode|networking|career|technical prep)\b/i },
  { key: "appointments", patterns: /\b(bürgeramt|appointment|termin|office|ausländerbehörde|doctor|arzt)\b/i },
  { key: "shopping", patterns: /\b(buy|grocer|shop|einkauf|supermarket|lidl|aldi)\b/i },
  { key: "travel", patterns: /\b(travel|flight|train|bahn|trip|reise|airport)\b/i },
  { key: "social", patterns: /\b(friends|friend|meet|dinner|party|coffee|freunde)\b/i },
  { key: "health", patterns: /\b(gym|workout|run|fitness|doctor|health|sport)\b/i },
  { key: "household", patterns: /\b(clean|laundry|household|chores|putzen|wäsche)\b/i },
];

const PRIORITY_HINTS: { priority: PlannerPriority; patterns: RegExp }[] = [
  { priority: "urgent", patterns: /\b(urgent|asap|critical|sofort)\b/i },
  { priority: "high", patterns: /\b(important|high priority|wichtig)\b/i },
  { priority: "low", patterns: /\b(low priority|whenever|optional)\b/i },
];

function dateKeyInTz(d: dayjs.Dayjs, tz: string): string {
  return d.tz(tz).format("YYYY-MM-DD");
}

function parseClock(raw: string): string | null {
  const cleaned = raw.trim().toLowerCase().replace(/\./g, ":");
  const ampm = cleaned.match(/^(\d{1,2})(?::(\d{2}))?\s*(am|pm)$/i);
  if (ampm) {
    let h = Number(ampm[1]);
    const m = Number(ampm[2] ?? "0");
    const mer = ampm[3].toLowerCase();
    if (mer === "pm" && h < 12) h += 12;
    if (mer === "am" && h === 12) h = 0;
    return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
  }
  const twentyFour = cleaned.match(/^(\d{1,2}):(\d{2})$/);
  if (twentyFour) {
    const h = Number(twentyFour[1]);
    const m = Number(twentyFour[2]);
    if (h >= 0 && h < 24 && m >= 0 && m < 60) {
      return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
    }
  }
  const bare = cleaned.match(/^(\d{1,2})\s*(am|pm)$/i);
  if (bare) return parseClock(`${bare[1]}:00 ${bare[2]}`);
  return null;
}

function wordToNumber(raw: string): number | null {
  const n = Number(raw);
  if (Number.isFinite(n)) return n;
  const map: Record<string, number> = {
    a: 1,
    an: 1,
    one: 1,
    two: 2,
    three: 3,
    four: 4,
    five: 5,
    six: 6,
    half: 0.5,
  };
  return map[raw.toLowerCase()] ?? null;
}

function extractDuration(text: string): { minutes: number | null; rest: string } {
  const hour = text.match(
    /\b(?:for\s+)?(\d+(?:\.\d+)?|an?|one|two|three|four|five|six|half)\s*(?:hours?|hrs?|stunden?)\b/i,
  );
  if (hour) {
    const value = wordToNumber(hour[1]);
    if (value != null) {
      return {
        minutes: Math.round(value * 60),
        rest: text.replace(hour[0], " ").replace(/\s+/g, " ").trim(),
      };
    }
  }
  const min = text.match(
    /\b(?:for\s+)?(\d+|an?|one|two|three|four|five|six|ten|fifteen|thirty)\s*(?:minutes?|mins?|minuten?)\b/i,
  );
  if (min) {
    const value = wordToNumber(min[1]);
    if (value != null) {
      return {
        minutes: value,
        rest: text.replace(min[0], " ").replace(/\s+/g, " ").trim(),
      };
    }
  }
  return { minutes: null, rest: text };
}

function extractRecurrence(text: string): { recurrence: PlannerRecurrence; rest: string } {
  if (/\bevery\s+morning\b/i.test(text) || /\bjeden\s+morgen\b/i.test(text)) {
    return {
      recurrence: { kind: "daily" },
      rest: text.replace(/\bevery\s+morning\b/gi, " ").replace(/\bjeden\s+morgen\b/gi, " ").replace(/\s+/g, " ").trim(),
    };
  }
  if (/\bevery\s+day\b/i.test(text) || /\btäglich\b/i.test(text)) {
    return {
      recurrence: { kind: "daily" },
      rest: text.replace(/\bevery\s+day\b/gi, " ").replace(/\btäglich\b/gi, " ").replace(/\s+/g, " ").trim(),
    };
  }
  if (/\bevery\s+week\b/i.test(text) || /\bwöchentlich\b/i.test(text)) {
    return {
      recurrence: { kind: "weekly", weekdays: [dayjs().day()] },
      rest: text.replace(/\bevery\s+week\b/gi, " ").replace(/\bwöchentlich\b/gi, " ").replace(/\s+/g, " ").trim(),
    };
  }
  return { recurrence: { kind: "none" }, rest: text };
}

function extractLocation(text: string): { location: string | null; rest: string } {
  const at = text.match(/\b(?:at|in|@)\s+([A-ZÄÖÜ][\wÄÖÜäöüß\- ]{1,40})/);
  if (at) {
    const location = at[1].trim().replace(/[.,;]+$/, "");
    return {
      location,
      rest: text.replace(at[0], " ").replace(/\s+/g, " ").trim(),
    };
  }
  const burgeramt = text.match(/\bBürgeramt(?:\s+in\s+[\wÄÖÜäöüß\- ]+)?\b/i);
  if (burgeramt) {
    return {
      location: burgeramt[0],
      rest: text.replace(burgeramt[0], " ").replace(/\s+/g, " ").trim(),
    };
  }
  return { location: null, rest: text };
}

function extractDateTime(
  text: string,
  now: dayjs.Dayjs,
  tz: string,
): { date: string | null; startTime: string | null; endTime: string | null; rest: string } {
  let rest = text;
  let date: string | null = null;
  let startTime: string | null = null;
  let endTime: string | null = null;

  const today = now.tz(tz).startOf("day");

  const relative: { re: RegExp; days: number | "weekday"; weekday?: number }[] = [
    { re: /\b(today|heute)\b/i, days: 0 },
    { re: /\b(tomorrow|morgen)\b/i, days: 1 },
    { re: /\b(day after tomorrow|übermorgen)\b/i, days: 2 },
    { re: /\bnext\s+week\b/i, days: 7 },
    { re: /\bnächste\s+woche\b/i, days: 7 },
  ];

  for (const r of relative) {
    if (r.re.test(rest)) {
      date = dateKeyInTz(today.add(r.days as number, "day"), tz);
      rest = rest.replace(r.re, " ").replace(/\s+/g, " ").trim();
      break;
    }
  }

  const weekdayNames: { re: RegExp; day: number }[] = [
    { re: /\b(on\s+)?(monday|montag)\b/i, day: 1 },
    { re: /\b(on\s+)?(tuesday|dienstag)\b/i, day: 2 },
    { re: /\b(on\s+)?(wednesday|mittwoch)\b/i, day: 3 },
    { re: /\b(on\s+)?(thursday|donnerstag)\b/i, day: 4 },
    { re: /\b(on\s+)?(friday|freitag)\b/i, day: 5 },
    { re: /\b(on\s+)?(saturday|samstag)\b/i, day: 6 },
    { re: /\b(on\s+)?(sunday|sonntag)\b/i, day: 0 },
  ];

  if (!date) {
    for (const w of weekdayNames) {
      if (w.re.test(rest)) {
        let candidate = today.day(w.day);
        if (candidate.isBefore(today) || candidate.isSame(today, "day")) {
          candidate = candidate.add(1, "week");
        }
        date = dateKeyInTz(candidate, tz);
        rest = rest.replace(w.re, " ").replace(/\s+/g, " ").trim();
        break;
      }
    }
  }

  const by = rest.match(/\bby\s+(monday|tuesday|wednesday|thursday|friday|saturday|sunday|montag|dienstag|mittwoch|donnerstag|freitag|samstag|sonntag)\b/i);
  if (by && !date) {
    const name = by[1].toLowerCase();
    const map: Record<string, number> = {
      monday: 1,
      montag: 1,
      tuesday: 2,
      dienstag: 2,
      wednesday: 3,
      mittwoch: 3,
      thursday: 4,
      donnerstag: 4,
      friday: 5,
      freitag: 5,
      saturday: 6,
      samstag: 6,
      sunday: 0,
      sonntag: 0,
    };
    const day = map[name];
    if (day !== undefined) {
      let candidate = today.day(day);
      if (!candidate.isAfter(today)) candidate = candidate.add(1, "week");
      date = dateKeyInTz(candidate, tz);
      rest = rest.replace(by[0], " ").replace(/\s+/g, " ").trim();
    }
  }

  const iso = rest.match(/\b(20\d{2}-\d{2}-\d{2})\b/);
  if (iso) {
    date = iso[1];
    rest = rest.replace(iso[0], " ").replace(/\s+/g, " ").trim();
  }

  const range = rest.match(
    /\b(?:from\s+)?(\d{1,2}(?::\d{2})?\s*(?:am|pm)?)\s*(?:-|–|to|until|bis)\s*(\d{1,2}(?::\d{2})?\s*(?:am|pm)?)\b/i,
  );
  if (range) {
    startTime = parseClock(range[1]);
    endTime = parseClock(range[2]);
    rest = rest.replace(range[0], " ").replace(/\s+/g, " ").trim();
  } else {
    const atTime = rest.match(/\b(?:at|um)\s+(\d{1,2}(?::\d{2})?\s*(?:am|pm)?)\b/i);
    if (atTime) {
      startTime = parseClock(atTime[1]);
      rest = rest.replace(atTime[0], " ").replace(/\s+/g, " ").trim();
    } else {
      const loose = rest.match(/\b(\d{1,2}(?::\d{2})?\s*(?:am|pm))\b/i);
      if (loose) {
        startTime = parseClock(loose[1]);
        rest = rest.replace(loose[0], " ").replace(/\s+/g, " ").trim();
      }
    }
  }

  if (!date && (startTime || /\btoday\b/i.test(text))) {
    date = dateKeyInTz(today, tz);
  }

  return { date, startTime, endTime, rest };
}

function guessCategory(text: string): string {
  for (const hint of CATEGORY_HINTS) {
    if (hint.patterns.test(text)) return hint.key;
  }
  return "personal";
}

function guessPriority(text: string): PlannerPriority {
  for (const hint of PRIORITY_HINTS) {
    if (hint.patterns.test(text)) return hint.priority;
  }
  return "medium";
}

function defaultReminders(startTime: string | null): PlannerReminder[] {
  if (!startTime) {
    return [{ id: createId("rem"), minutesBefore: 60 * 9, label: "Morning of" }];
  }
  return [{ id: createId("rem"), minutesBefore: 15, label: "15 min before" }];
}

function cleanTitle(raw: string): string {
  return raw
    .replace(/^(please\s+)?(remind me to|i need to|todo[:\s]+)\s*/i, "")
    .replace(/\s+/g, " ")
    .replace(/^[\s,;:-]+|[\s,;:-]+$/g, "")
    .replace(/^\w/, (c) => c.toUpperCase());
}

/**
 * Heuristic natural-language parse for Quick Add.
 * Uses Europe/Berlin by default (or provided timezone).
 */
export function parseNaturalLanguage(
  input: string,
  options?: { now?: Date; timezone?: string },
): ParsedPlannerInput {
  const tz = options?.timezone || DEFAULT_TZ;
  const now = dayjs(options?.now ?? new Date()).tz(tz);
  const original = input.trim();

  let working = original;
  const { recurrence, rest: afterRecurrence } = extractRecurrence(working);
  working = afterRecurrence;

  const { minutes: durationMinutes, rest: afterDuration } = extractDuration(working);
  working = afterDuration;

  const { location, rest: afterLocation } = extractLocation(working);
  working = afterLocation;

  const { date, startTime, endTime, rest: afterDate } = extractDateTime(working, now, tz);
  working = afterDate;

  let resolvedEnd = endTime;
  let resolvedDuration = durationMinutes;
  if (startTime && endTime && !resolvedDuration) {
    const [sh, sm] = startTime.split(":").map(Number);
    const [eh, em] = endTime.split(":").map(Number);
    resolvedDuration = eh * 60 + em - (sh * 60 + sm);
    if (resolvedDuration <= 0) resolvedDuration = null;
  } else if (startTime && resolvedDuration && !endTime) {
    const [sh, sm] = startTime.split(":").map(Number);
    const total = sh * 60 + sm + resolvedDuration;
    resolvedEnd = `${String(Math.floor(total / 60) % 24).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
  }

  const title = cleanTitle(working) || cleanTitle(original) || "Untitled task";
  const categoryKey = guessCategory(original);
  const priority = guessPriority(original);

  let confidence = 0.35;
  if (date) confidence += 0.2;
  if (startTime) confidence += 0.15;
  if (location) confidence += 0.1;
  if (categoryKey !== "personal") confidence += 0.1;
  if (recurrence.kind !== "none") confidence += 0.05;
  confidence = Math.min(0.95, confidence);

  return {
    title,
    date,
    startTime,
    endTime: resolvedEnd,
    durationMinutes: resolvedDuration,
    categoryKey,
    location,
    priority,
    notes: null,
    reminders: defaultReminders(startTime),
    recurrence,
    confidence,
  };
}
