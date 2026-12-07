import { eq } from "drizzle-orm";

import { ensureSchema, getDb } from "@/db/client";
import {
  careerProfile,
  germanAnswerAttempts,
  germanGrammarProgress,
  germanSessions,
  germanVocabProgress,
  jobApplications,
  notificationSchedules,
} from "@/db/schema";
import { assertFreshReplace } from "@/db/repositories/safety";
import {
  defaultCareerProfile,
  type CareerProfile,
  type CareerSnapshot,
  type GermanAnswerAttempt,
  type GermanGrammarProgress,
  type GermanSession,
  type GermanVocabProgress,
  type JobApplication,
  type NotificationSchedule,
} from "@/types/career";

function parseJson<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export async function getCareer(userId: string): Promise<CareerSnapshot> {
  await ensureSchema();
  const db = getDb();
  const [profileRows, vocabRows, grammarRows, sessionRows, attemptRows, jobRows, scheduleRows] =
    await Promise.all([
      db.select().from(careerProfile).where(eq(careerProfile.userId, userId)).limit(1),
      db.select().from(germanVocabProgress).where(eq(germanVocabProgress.userId, userId)),
      db.select().from(germanGrammarProgress).where(eq(germanGrammarProgress.userId, userId)),
      db.select().from(germanSessions).where(eq(germanSessions.userId, userId)),
      db.select().from(germanAnswerAttempts).where(eq(germanAnswerAttempts.userId, userId)),
      db.select().from(jobApplications).where(eq(jobApplications.userId, userId)),
      db.select().from(notificationSchedules).where(eq(notificationSchedules.userId, userId)),
    ]);

  const profile =
    profileRows[0] != null
      ? { ...defaultCareerProfile(), ...parseJson<CareerProfile>(profileRows[0].payloadJson, defaultCareerProfile()) }
      : defaultCareerProfile();

  return {
    profile,
    vocabProgress: vocabRows.map((r) => ({
      wordId: r.wordId,
      status: r.status as GermanVocabProgress["status"],
      correctCount: r.correctCount,
      incorrectCount: r.incorrectCount,
      difficult: r.difficult,
      nextReviewAt: r.nextReviewAt,
      lastSeenAt: r.lastSeenAt,
      introducedOn: r.introducedOn,
    })),
    grammarProgress: grammarRows.map((r) => ({
      topicId: r.topicId,
      status: r.status as GermanGrammarProgress["status"],
      score: r.score,
    })),
    sessions: sessionRows.map((r) => ({
      id: r.id,
      dateKey: r.dateKey,
      phasesJson: r.phasesJson,
      vocabScore: r.vocabScore,
      grammarScore: r.grammarScore,
      testScore: r.testScore,
      streakEligible: r.streakEligible,
      completed: r.completed,
      createdAt: r.createdAt,
      updatedAt: r.updatedAt,
    })),
    attempts: attemptRows.map((r) => ({
      id: r.id,
      sessionId: r.sessionId,
      promptType: r.promptType,
      promptId: r.promptId,
      userAnswer: r.userAnswer,
      correct: r.correct,
      feedback: parseJson<GermanAnswerAttempt["feedback"]>(r.feedbackJson, {}),
      createdAt: r.createdAt,
    })),
    applications: jobRows.map((r) => ({
      id: r.id,
      company: r.company,
      title: r.title,
      descriptionOrUrl: r.descriptionOrUrl,
      location: r.location,
      jobType: r.jobType,
      skills: parseJson<string[]>(r.skillsJson, []),
      requiredGermanLevel: r.requiredGermanLevel,
      applicationDate: r.applicationDate,
      status: r.status as JobApplication["status"],
      contact: r.contact,
      followUpDate: r.followUpDate,
      interviewDate: r.interviewDate,
      deadline: r.deadline,
      notes: r.notes,
      createdAt: r.createdAt,
      updatedAt: r.updatedAt,
    })),
    schedules: scheduleRows.map((r) => ({
      id: r.id,
      category: r.category as NotificationSchedule["category"],
      time: r.time,
      daysOfWeek: parseJson<number[]>(r.daysOfWeekJson, [1, 2, 3, 4, 5]),
      enabled: r.enabled,
      timezone: r.timezone,
      label: r.label,
    })),
  };
}

export async function saveCareer(
  userId: string,
  snapshot: CareerSnapshot,
  knownCount = 0,
): Promise<void> {
  await ensureSchema();
  const db = getDb();
  const existing = await db
    .select({ id: jobApplications.id })
    .from(jobApplications)
    .where(eq(jobApplications.userId, userId));
  assertFreshReplace({
    resource: "career",
    existingCount: existing.length,
    knownCount,
    incomingCount: snapshot.applications.length,
  });

  await db.delete(careerProfile).where(eq(careerProfile.userId, userId));
  await db.delete(germanVocabProgress).where(eq(germanVocabProgress.userId, userId));
  await db.delete(germanGrammarProgress).where(eq(germanGrammarProgress.userId, userId));
  await db.delete(germanSessions).where(eq(germanSessions.userId, userId));
  await db.delete(germanAnswerAttempts).where(eq(germanAnswerAttempts.userId, userId));
  await db.delete(jobApplications).where(eq(jobApplications.userId, userId));
  await db.delete(notificationSchedules).where(eq(notificationSchedules.userId, userId));

  await db.insert(careerProfile).values({
    userId,
    payloadJson: JSON.stringify(snapshot.profile),
    updatedAt: snapshot.profile.updatedAt || new Date().toISOString(),
  });

  if (snapshot.vocabProgress.length) {
    await db.insert(germanVocabProgress).values(
      snapshot.vocabProgress.map((v) => ({
        userId,
        wordId: v.wordId,
        status: v.status,
        correctCount: v.correctCount,
        incorrectCount: v.incorrectCount,
        difficult: v.difficult,
        nextReviewAt: v.nextReviewAt,
        lastSeenAt: v.lastSeenAt,
        introducedOn: v.introducedOn,
      })),
    );
  }
  if (snapshot.grammarProgress.length) {
    await db.insert(germanGrammarProgress).values(
      snapshot.grammarProgress.map((g) => ({
        userId,
        topicId: g.topicId,
        status: g.status,
        score: g.score,
      })),
    );
  }
  if (snapshot.sessions.length) {
    await db.insert(germanSessions).values(
      snapshot.sessions.map((s) => ({
        id: s.id,
        userId,
        dateKey: s.dateKey,
        phasesJson: s.phasesJson,
        vocabScore: s.vocabScore,
        grammarScore: s.grammarScore,
        testScore: s.testScore,
        streakEligible: s.streakEligible,
        completed: s.completed,
        createdAt: s.createdAt,
        updatedAt: s.updatedAt,
      })),
    );
  }
  if (snapshot.attempts?.length) {
    await db.insert(germanAnswerAttempts).values(
      snapshot.attempts.map((a) => ({
        id: a.id,
        userId,
        sessionId: a.sessionId,
        promptType: a.promptType,
        promptId: a.promptId,
        userAnswer: a.userAnswer,
        correct: a.correct,
        feedbackJson: JSON.stringify(a.feedback ?? {}),
        createdAt: a.createdAt,
      })),
    );
  }
  if (snapshot.applications.length) {
    await db.insert(jobApplications).values(
      snapshot.applications.map((a) => ({
        id: a.id,
        userId,
        company: a.company,
        title: a.title,
        descriptionOrUrl: a.descriptionOrUrl,
        location: a.location,
        jobType: a.jobType,
        skillsJson: JSON.stringify(a.skills ?? []),
        requiredGermanLevel: a.requiredGermanLevel,
        applicationDate: a.applicationDate,
        status: a.status,
        contact: a.contact,
        followUpDate: a.followUpDate,
        interviewDate: a.interviewDate,
        deadline: a.deadline,
        notes: a.notes,
        createdAt: a.createdAt,
        updatedAt: a.updatedAt,
      })),
    );
  }
  if (snapshot.schedules.length) {
    await db.insert(notificationSchedules).values(
      snapshot.schedules.map((s) => ({
        id: s.id,
        userId,
        category: s.category,
        time: s.time,
        daysOfWeekJson: JSON.stringify(s.daysOfWeek),
        enabled: s.enabled,
        timezone: s.timezone,
        label: s.label,
      })),
    );
  }
}

export type { GermanSession };
