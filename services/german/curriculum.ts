import { getGrammarPack } from "@/services/german/content";
import type { GermanGrammarProgress } from "@/types/career";
import type { GrammarTopic } from "@/types/german";

const READY_SCORE = 60;

/** Ensure grammar progress rows exist; first topic available. */
export function unlockGrammarDefaults(grammarProgress: GermanGrammarProgress[]): GermanGrammarProgress[] {
  const pack = getGrammarPack();
  if (grammarProgress.length === 0) {
    return pack.map((t, i) => ({
      topicId: t.id,
      status: i === 0 ? "available" : "locked",
      score: 0,
    }));
  }
  const byId = new Map(grammarProgress.map((g) => [g.topicId, g]));
  return pack.map((t, i) => {
    const existing = byId.get(t.id);
    if (existing) return existing;
    return {
      topicId: t.id,
      status: i === 0 ? "available" : "locked",
      score: 0,
    };
  });
}

/** Pick the active grammar topic for today’s lesson. */
export function pickGrammarTopic(grammarProgress: GermanGrammarProgress[]): GrammarTopic {
  const pack = getGrammarPack();
  const progress = unlockGrammarDefaults(grammarProgress);
  const byId = new Map(progress.map((g) => [g.topicId, g]));

  for (const topic of pack) {
    const state = byId.get(topic.id);
    if (!state) continue;
    if (state.status === "mastered") continue;
    if (topic.order === 1) return topic;
    const prev = pack.find((t) => t.order === topic.order - 1);
    if (!prev) return topic;
    const prevState = byId.get(prev.id);
    if (prevState && (prevState.status === "mastered" || prevState.score >= READY_SCORE)) {
      return topic;
    }
    // Still locked behind previous — stay on previous if not mastered
    if (prevState && prevState.status !== "mastered") return prev;
  }
  return pack[pack.length - 1] ?? pack[0];
}

export function applyGrammarScore(
  grammarProgress: GermanGrammarProgress[],
  topicId: string,
  score: number,
): GermanGrammarProgress[] {
  const updated = unlockGrammarDefaults(grammarProgress).map((g) => {
    if (g.topicId !== topicId) return g;
    return {
      ...g,
      score: Math.max(g.score, score),
      status: score >= 80 ? ("mastered" as const) : ("in_progress" as const),
    };
  });
  const pack = getGrammarPack();
  const idx = pack.findIndex((t) => t.id === topicId);
  if (idx >= 0 && score >= READY_SCORE) {
    const nextId = pack[idx + 1]?.id;
    if (nextId) {
      return updated.map((g) =>
        g.topicId === nextId && g.status === "locked" ? { ...g, status: "available" } : g,
      );
    }
  }
  return updated;
}
