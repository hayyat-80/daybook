export type CefrLevel = "A1" | "A2" | "B1" | "B2";

export type GermanTopic =
  | "everyday"
  | "shopping"
  | "university"
  | "work"
  | "travel"
  | "food"
  | "healthcare"
  | "social"
  | "government";

export type WeeklyTargets = {
  germanDaysPerWeek: number;
  jobApplicationsPerWeek: number;
  interviewPrepSessions: number;
  networkingConversations: number;
  weeklyReviews: number;
};

export type CareerProfile = {
  locationLabel: string;
  timezone: string;
  education: string;
  experienceYears: number;
  germanLevel: CefrLevel;
  germanTarget: CefrLevel;
  careerGoal: string;
  availableHoursDaily: number;
  weeklyTargets: WeeklyTargets;
  placementCompleted: boolean;
  weakAreas: string[];
  lastLessonDateKey: string | null;
  updatedAt: string;
};

export type JobApplicationStatus =
  | "interested"
  | "to_apply"
  | "applied"
  | "follow_up"
  | "interview_scheduled"
  | "technical_interview"
  | "rejected"
  | "offer";

export type JobApplication = {
  id: string;
  company: string;
  title: string;
  descriptionOrUrl: string;
  location: string;
  jobType: string;
  skills: string[];
  requiredGermanLevel: string;
  applicationDate: string | null;
  status: JobApplicationStatus;
  contact: string;
  followUpDate: string | null;
  interviewDate: string | null;
  deadline: string | null;
  notes: string;
  createdAt: string;
  updatedAt: string;
};

export type JobApplicationDraft = Omit<JobApplication, "id" | "createdAt" | "updatedAt">;

export type PushSubscriptionRecord = {
  id: string;
  endpoint: string;
  p256dh: string;
  auth: string;
  userAgent: string;
  createdAt: string;
};

export type NotificationCategory = "german" | "jobs" | "career";

export type NotificationSchedule = {
  id: string;
  category: NotificationCategory;
  time: string;
  daysOfWeek: number[];
  enabled: boolean;
  timezone: string;
  label: string;
};

export type GermanAnswerAttempt = {
  id: string;
  sessionId: string;
  promptType: string;
  promptId: string;
  userAnswer: string;
  correct: boolean;
  feedback: { en?: string; ur?: string };
  createdAt: string;
};

export type CareerSnapshot = {
  profile: CareerProfile;
  applications: JobApplication[];
  vocabProgress: GermanVocabProgress[];
  grammarProgress: GermanGrammarProgress[];
  sessions: GermanSession[];
  attempts: GermanAnswerAttempt[];
  schedules: NotificationSchedule[];
};

export type GermanVocabStatus = "new" | "learning" | "review" | "mastered" | "difficult";

export type GermanVocabProgress = {
  wordId: string;
  status: GermanVocabStatus;
  correctCount: number;
  incorrectCount: number;
  difficult: boolean;
  nextReviewAt: string | null;
  lastSeenAt: string | null;
  introducedOn: string | null;
};

export type GermanGrammarStatus = "locked" | "available" | "in_progress" | "mastered";

export type GermanGrammarProgress = {
  topicId: string;
  status: GermanGrammarStatus;
  score: number;
};

export type GermanSession = {
  id: string;
  dateKey: string;
  phasesJson: string;
  vocabScore: number;
  grammarScore: number;
  testScore: number;
  streakEligible: boolean;
  completed: boolean;
  createdAt: string;
  updatedAt: string;
};

export const DEFAULT_WEEKLY_TARGETS: WeeklyTargets = {
  germanDaysPerWeek: 6,
  jobApplicationsPerWeek: 6,
  interviewPrepSessions: 3,
  networkingConversations: 2,
  weeklyReviews: 1,
};

export function defaultCareerProfile(now = new Date().toISOString()): CareerProfile {
  return {
    locationLabel: "Chemnitz, Germany",
    timezone: "Europe/Berlin",
    education: "Master's in Automotive Software Engineering, TU Chemnitz",
    experienceYears: 5,
    germanLevel: "A1",
    germanTarget: "A2",
    careerGoal: "Full-time software engineering employment in Germany",
    availableHoursDaily: 5,
    weeklyTargets: { ...DEFAULT_WEEKLY_TARGETS },
    placementCompleted: false,
    weakAreas: [],
    lastLessonDateKey: null,
    updatedAt: now,
  };
}

export const JOB_STATUSES: JobApplicationStatus[] = [
  "interested",
  "to_apply",
  "applied",
  "follow_up",
  "interview_scheduled",
  "technical_interview",
  "rejected",
  "offer",
];
