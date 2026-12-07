import { create } from "zustand";

import { findDuplicateApplication } from "@/services/career/jobs";
import { applyGrammarScore, unlockGrammarDefaults } from "@/services/german/curriculum";
import { applyAnswer } from "@/services/german/srs";
import { canPersistToRemote } from "@/services/persistence/loadResult";
import { loadCareer, saveCareerSnapshot } from "@/services/persistence/storage";
import { createId } from "@/services/timetable/recurrence";
import {
  defaultCareerProfile,
  type CareerProfile,
  type CareerSnapshot,
  type GermanAnswerAttempt,
  type GermanGrammarProgress,
  type GermanSession,
  type GermanVocabProgress,
  type JobApplication,
  type JobApplicationDraft,
  type NotificationSchedule,
} from "@/types/career";

type CareerState = {
  hydrated: boolean;
  canPersist: boolean;
  knownCount: number;
  profile: CareerProfile;
  applications: JobApplication[];
  vocabProgress: GermanVocabProgress[];
  grammarProgress: GermanGrammarProgress[];
  sessions: GermanSession[];
  attempts: GermanAnswerAttempt[];
  schedules: NotificationSchedule[];
  hydrate: () => Promise<void>;
  updateProfile: (patch: Partial<CareerProfile>) => Promise<void>;
  upsertApplication: (
    draft: JobApplicationDraft,
    id?: string,
  ) => Promise<{ ok: true } | { ok: false; duplicate: JobApplication }>;
  removeApplication: (id: string) => Promise<void>;
  recordVocabAnswer: (wordId: string, correct: boolean, dateKey: string) => Promise<void>;
  recordAttempt: (input: {
    sessionId: string;
    promptType: string;
    promptId: string;
    userAnswer: string;
    correct: boolean;
    feedback?: { en?: string; ur?: string };
  }) => Promise<void>;
  introduceWords: (wordIds: string[], dateKey: string) => Promise<void>;
  setGrammarProgress: (topicId: string, score: number) => Promise<void>;
  saveSession: (
    session: Omit<GermanSession, "id" | "createdAt" | "updatedAt"> & { id?: string },
  ) => Promise<GermanSession>;
  setSchedules: (schedules: NotificationSchedule[]) => Promise<void>;
};

function snapshot(get: () => CareerState): CareerSnapshot {
  const s = get();
  return {
    profile: s.profile,
    applications: s.applications,
    vocabProgress: s.vocabProgress,
    grammarProgress: s.grammarProgress,
    sessions: s.sessions,
    attempts: s.attempts,
    schedules: s.schedules,
  };
}

async function persist(get: () => CareerState, set: (p: Partial<CareerState>) => void) {
  const s = get();
  if (!s.canPersist) return;
  await saveCareerSnapshot(snapshot(get), s.knownCount);
  set({ knownCount: get().applications.length });
}

export const useCareerStore = create<CareerState>((set, get) => ({
  hydrated: false,
  canPersist: false,
  knownCount: 0,
  profile: defaultCareerProfile(),
  applications: [],
  vocabProgress: [],
  grammarProgress: unlockGrammarDefaults([]),
  sessions: [],
  attempts: [],
  schedules: defaultSchedules(),

  hydrate: async () => {
    const loaded = await loadCareer();
    if (!loaded) {
      set({
        hydrated: true,
        canPersist: true,
        knownCount: 0,
        profile: defaultCareerProfile(),
        applications: [],
        vocabProgress: [],
        grammarProgress: unlockGrammarDefaults([]),
        sessions: [],
        attempts: [],
        schedules: defaultSchedules(),
      });
      return;
    }
    set({
      hydrated: true,
      canPersist: canPersistToRemote(loaded.source) || loaded.source === "local",
      knownCount: loaded.data.applications?.length ?? 0,
      profile: loaded.data.profile ?? defaultCareerProfile(),
      applications: loaded.data.applications ?? [],
      vocabProgress: loaded.data.vocabProgress ?? [],
      grammarProgress: unlockGrammarDefaults(loaded.data.grammarProgress ?? []),
      sessions: loaded.data.sessions ?? [],
      attempts: loaded.data.attempts ?? [],
      schedules: loaded.data.schedules?.length ? loaded.data.schedules : defaultSchedules(),
    });
  },

  updateProfile: async (patch) => {
    const profile = { ...get().profile, ...patch, updatedAt: new Date().toISOString() };
    set({ profile });
    await persist(get, set);
  },

  upsertApplication: async (draft, id) => {
    const dup = findDuplicateApplication(get().applications, draft.company, draft.title, id);
    if (dup) return { ok: false, duplicate: dup };
    const now = new Date().toISOString();
    if (id) {
      set({
        applications: get().applications.map((a) =>
          a.id === id ? { ...a, ...draft, updatedAt: now } : a,
        ),
      });
    } else {
      const app: JobApplication = {
        ...draft,
        id: createId("job"),
        createdAt: now,
        updatedAt: now,
      };
      set({ applications: [...get().applications, app] });
    }
    await persist(get, set);
    return { ok: true };
  },

  removeApplication: async (id) => {
    set({ applications: get().applications.filter((a) => a.id !== id) });
    await persist(get, set);
  },

  recordVocabAnswer: async (wordId, correct, dateKey) => {
    const existing = get().vocabProgress.find((v) => v.wordId === wordId);
    const next = applyAnswer(existing, wordId, correct, dateKey);
    set({
      vocabProgress: [...get().vocabProgress.filter((v) => v.wordId !== wordId), next],
    });
    await persist(get, set);
  },

  recordAttempt: async (input) => {
    const attempt: GermanAnswerAttempt = {
      id: createId("gatt"),
      sessionId: input.sessionId,
      promptType: input.promptType,
      promptId: input.promptId,
      userAnswer: input.userAnswer,
      correct: input.correct,
      feedback: input.feedback ?? {},
      createdAt: new Date().toISOString(),
    };
    set({ attempts: [...get().attempts, attempt].slice(-500) });
    await persist(get, set);
  },

  introduceWords: async (wordIds, dateKey) => {
    const map = new Map(get().vocabProgress.map((v) => [v.wordId, v]));
    for (const wordId of wordIds) {
      const cur = map.get(wordId);
      if (cur?.introducedOn) continue;
      map.set(wordId, {
        wordId,
        status: "learning",
        correctCount: 0,
        incorrectCount: 0,
        difficult: false,
        nextReviewAt: null,
        lastSeenAt: new Date().toISOString(),
        introducedOn: dateKey,
      });
    }
    set({ vocabProgress: [...map.values()] });
    await persist(get, set);
  },

  setGrammarProgress: async (topicId, score) => {
    set({ grammarProgress: applyGrammarScore(get().grammarProgress, topicId, score) });
    await persist(get, set);
  },

  saveSession: async (session) => {
    const now = new Date().toISOString();
    const existing = get().sessions.find((s) => s.dateKey === session.dateKey);
    const next: GermanSession = {
      id: session.id ?? existing?.id ?? createId("gsess"),
      dateKey: session.dateKey,
      phasesJson: session.phasesJson,
      vocabScore: session.vocabScore,
      grammarScore: session.grammarScore,
      testScore: session.testScore,
      streakEligible: session.streakEligible,
      completed: session.completed,
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
    };
    set({
      sessions: [...get().sessions.filter((s) => s.dateKey !== next.dateKey), next],
      profile: {
        ...get().profile,
        lastLessonDateKey: session.completed ? session.dateKey : get().profile.lastLessonDateKey,
        updatedAt: now,
      },
    });
    await persist(get, set);
    return next;
  },

  setSchedules: async (schedules) => {
    set({ schedules });
    await persist(get, set);
  },
}));

function defaultSchedules(): NotificationSchedule[] {
  return [
    {
      id: "sch_german_morning",
      category: "german",
      time: "09:00",
      daysOfWeek: [1, 2, 3, 4, 5, 6],
      enabled: true,
      timezone: "Europe/Berlin",
      label: "German lesson",
    },
    {
      id: "sch_jobs_afternoon",
      category: "jobs",
      time: "15:00",
      daysOfWeek: [1, 2, 3, 4, 5],
      enabled: true,
      timezone: "Europe/Berlin",
      label: "Job applications",
    },
  ];
}
