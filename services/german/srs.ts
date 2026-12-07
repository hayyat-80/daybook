import type { GermanVocabProgress } from "@/types/career";

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

/** Schedule next review after an answer. */
export function nextReviewAfterAnswer(correct: boolean, incorrectCount: number, now = Date.now()): string {
  if (!correct) return new Date(now + 4 * HOUR).toISOString();
  if (incorrectCount >= 3) return new Date(now + 1 * DAY).toISOString();
  if (incorrectCount >= 1) return new Date(now + 2 * DAY).toISOString();
  return new Date(now + 4 * DAY).toISOString();
}

export function isDue(progress: GermanVocabProgress, now = Date.now()): boolean {
  if (!progress.nextReviewAt) return progress.status !== "new" && progress.status !== "mastered";
  return new Date(progress.nextReviewAt).getTime() <= now;
}

/** Priority queue: incorrect/difficult/overdue first. */
export function pickRevisionWordIds(
  progress: GermanVocabProgress[],
  limit: number,
  now = Date.now(),
): string[] {
  const scored = progress
    .filter((p) => p.introducedOn)
    .map((p) => {
      let score = 0;
      if (p.incorrectCount > 0) score += 50 + p.incorrectCount * 10;
      if (p.difficult) score += 40;
      if (isDue(p, now)) score += 30;
      if (p.status === "learning" || p.status === "review") score += 10;
      if (p.status === "mastered") score -= 20;
      const last = p.lastSeenAt ? new Date(p.lastSeenAt).getTime() : 0;
      score += Math.min(20, Math.floor((now - last) / DAY));
      return { id: p.wordId, score };
    })
    .toSorted((a, b) => b.score - a.score);
  return scored.slice(0, limit).map((s) => s.id);
}

export function applyAnswer(
  current: GermanVocabProgress | undefined,
  wordId: string,
  correct: boolean,
  dateKey: string,
  now = new Date().toISOString(),
): GermanVocabProgress {
  const base: GermanVocabProgress = current ?? {
    wordId,
    status: "learning",
    correctCount: 0,
    incorrectCount: 0,
    difficult: false,
    nextReviewAt: null,
    lastSeenAt: null,
    introducedOn: dateKey,
  };
  const correctCount = base.correctCount + (correct ? 1 : 0);
  const incorrectCount = base.incorrectCount + (correct ? 0 : 1);
  const difficult = incorrectCount >= 2 || base.difficult;
  let status = base.status;
  if (!correct) status = "difficult";
  else if (correctCount >= 5 && incorrectCount === 0) status = "mastered";
  else if (correctCount >= 2) status = "review";
  else status = "learning";

  return {
    ...base,
    wordId,
    correctCount,
    incorrectCount,
    difficult,
    status,
    lastSeenAt: now,
    nextReviewAt: nextReviewAfterAnswer(correct, incorrectCount, Date.parse(now)),
    introducedOn: base.introducedOn ?? dateKey,
  };
}
