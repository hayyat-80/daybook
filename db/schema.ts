import { integer, primaryKey, real, sqliteTable, text } from "drizzle-orm/sqlite-core";

/** App accounts — roles: admin | user (extensible). */
export const users = sqliteTable("users", {
  id: text("id").primaryKey(),
  email: text("email").notNull().unique(),
  name: text("name").notNull(),
  passwordHash: text("password_hash").notNull(),
  role: text("role").notNull().default("user"),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

/** Per-user preferences. */
export const settings = sqliteTable("settings", {
  userId: text("user_id").primaryKey(),
  calculationMethod: text("calculation_method").notNull(),
  madhab: text("madhab").notNull(),
  highLatitudeRule: text("high_latitude_rule").notNull(),
  adjustmentsJson: text("adjustments_json").notNull(),
  appearance: text("appearance").notNull(),
  language: text("language").notNull(),
  hapticFeedback: integer("haptic_feedback", { mode: "boolean" }).notNull(),
  soundEnabled: integer("sound_enabled", { mode: "boolean" }).notNull(),
  firstDayOfWeek: integer("first_day_of_week").notNull(),
  autoLocationUpdates: integer("auto_location_updates", { mode: "boolean" }).notNull(),
  notificationsJson: text("notifications_json").notNull(),
  updatedAt: text("updated_at").notNull(),
});

/** Per-user location for prayer times. */
export const location = sqliteTable("location", {
  userId: text("user_id").primaryKey(),
  latitude: real("latitude").notNull(),
  longitude: real("longitude").notNull(),
  city: text("city").notNull(),
  country: text("country").notNull(),
  timezone: text("timezone").notNull(),
  source: text("source").notNull(),
  updatedAt: text("updated_at").notNull(),
});

/** Per-user app flags. */
export const appState = sqliteTable("app_state", {
  userId: text("user_id").primaryKey(),
  onboardingComplete: integer("onboarding_complete", { mode: "boolean" }).notNull().default(false),
  activeSemesterId: text("active_semester_id"),
});

/** One row per user + calendar day of prayer tracking. */
export const prayerLogs = sqliteTable(
  "prayer_logs",
  {
    userId: text("user_id").notNull(),
    dateKey: text("date_key").notNull(),
    fajr: text("fajr").notNull(),
    dhuhr: text("dhuhr").notNull(),
    asr: text("asr").notNull(),
    maghrib: text("maghrib").notNull(),
    isha: text("isha").notNull(),
    updatedAt: text("updated_at").notNull(),
  },
  (t) => ({
    pk: primaryKey({ columns: [t.userId, t.dateKey] }),
  }),
);

export const semesters = sqliteTable("semesters", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull(),
  name: text("name").notNull(),
  startDate: text("start_date"),
  endDate: text("end_date"),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

export const semesterBreaks = sqliteTable("semester_breaks", {
  id: text("id").primaryKey(),
  semesterId: text("semester_id").notNull(),
  name: text("name").notNull(),
  startDate: text("start_date").notNull(),
  endDate: text("end_date").notNull(),
});

export const courses = sqliteTable("courses", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull(),
  semesterId: text("semester_id").notNull(),
  title: text("title").notNull(),
  color: text("color").notNull(),
  mandatory: integer("mandatory", { mode: "boolean" }).notNull().default(false),
  note: text("note"),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

export const courseSessions = sqliteTable("course_sessions", {
  id: text("id").primaryKey(),
  courseId: text("course_id").notNull(),
  label: text("label").notNull(),
  room: text("room").notNull().default(""),
  startTime: text("start_time").notNull(),
  endTime: text("end_time").notNull(),
  recurrence: text("recurrence").notNull(),
  datesJson: text("dates_json"),
  weekday: integer("weekday"),
  startDate: text("start_date"),
  endDate: text("end_date"),
  enabled: integer("enabled", { mode: "boolean" }).notNull().default(true),
});

/** Assignments / exams / other study deadlines. */
export const studyDeadlines = sqliteTable("study_deadlines", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull(),
  title: text("title").notNull(),
  dueDate: text("due_date").notNull(),
  note: text("note"),
  done: integer("done", { mode: "boolean" }).notNull().default(false),
  courseId: text("course_id"),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

/** Personal daily planner — categories (system + custom). */
export const plannerCategories = sqliteTable("planner_categories", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull(),
  key: text("key").notNull(),
  name: text("name").notNull(),
  icon: text("icon").notNull(),
  color: text("color").notNull(),
  isSystem: integer("is_system", { mode: "boolean" }).notNull().default(false),
  sortOrder: integer("sort_order").notNull().default(0),
});

/** Personal daily planner tasks (native). Linked module items stay in source tables. */
export const plannerTasks = sqliteTable("planner_tasks", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull(),
  title: text("title").notNull(),
  description: text("description"),
  categoryKey: text("category_key").notNull(),
  date: text("date"),
  startTime: text("start_time"),
  endTime: text("end_time"),
  durationMinutes: integer("duration_minutes"),
  location: text("location"),
  priority: text("priority").notNull().default("medium"),
  status: text("status").notNull().default("not_started"),
  notes: text("notes"),
  url: text("url"),
  subtasksJson: text("subtasks_json").notNull().default("[]"),
  remindersJson: text("reminders_json").notNull().default("[]"),
  recurrenceJson: text("recurrence_json").notNull().default('{"kind":"none"}'),
  sourceType: text("source_type").notNull().default("planner"),
  sourceId: text("source_id"),
  completedAt: text("completed_at"),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

/** Morning / evening planner reviews. */
export const plannerReviews = sqliteTable("planner_reviews", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull(),
  dateKey: text("date_key").notNull(),
  kind: text("kind").notNull(),
  payloadJson: text("payload_json").notNull(),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

/** Career profile / goals (also stores German tutor profile fields). */
export const careerProfile = sqliteTable("career_profile", {
  userId: text("user_id").primaryKey(),
  payloadJson: text("payload_json").notNull(),
  updatedAt: text("updated_at").notNull(),
});

export const germanVocabProgress = sqliteTable(
  "german_vocab_progress",
  {
    userId: text("user_id").notNull(),
    wordId: text("word_id").notNull(),
    status: text("status").notNull().default("new"),
    correctCount: integer("correct_count").notNull().default(0),
    incorrectCount: integer("incorrect_count").notNull().default(0),
    difficult: integer("difficult", { mode: "boolean" }).notNull().default(false),
    nextReviewAt: text("next_review_at"),
    lastSeenAt: text("last_seen_at"),
    introducedOn: text("introduced_on"),
  },
  (t) => ({
    pk: primaryKey({ columns: [t.userId, t.wordId] }),
  }),
);

export const germanGrammarProgress = sqliteTable(
  "german_grammar_progress",
  {
    userId: text("user_id").notNull(),
    topicId: text("topic_id").notNull(),
    status: text("status").notNull().default("locked"),
    score: integer("score").notNull().default(0),
  },
  (t) => ({
    pk: primaryKey({ columns: [t.userId, t.topicId] }),
  }),
);

export const germanSessions = sqliteTable("german_sessions", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull(),
  dateKey: text("date_key").notNull(),
  phasesJson: text("phases_json").notNull().default("{}"),
  vocabScore: integer("vocab_score").notNull().default(0),
  grammarScore: integer("grammar_score").notNull().default(0),
  testScore: integer("test_score").notNull().default(0),
  streakEligible: integer("streak_eligible", { mode: "boolean" }).notNull().default(false),
  completed: integer("completed", { mode: "boolean" }).notNull().default(false),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

export const germanAnswerAttempts = sqliteTable("german_answer_attempts", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull(),
  sessionId: text("session_id").notNull(),
  promptType: text("prompt_type").notNull(),
  promptId: text("prompt_id").notNull(),
  userAnswer: text("user_answer").notNull(),
  correct: integer("correct", { mode: "boolean" }).notNull(),
  feedbackJson: text("feedback_json").notNull().default("{}"),
  createdAt: text("created_at").notNull(),
});

export const jobApplications = sqliteTable("job_applications", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull(),
  company: text("company").notNull(),
  title: text("title").notNull(),
  descriptionOrUrl: text("description_or_url").notNull().default(""),
  location: text("location").notNull().default(""),
  jobType: text("job_type").notNull().default(""),
  skillsJson: text("skills_json").notNull().default("[]"),
  requiredGermanLevel: text("required_german_level").notNull().default(""),
  applicationDate: text("application_date"),
  status: text("status").notNull().default("interested"),
  contact: text("contact").notNull().default(""),
  followUpDate: text("follow_up_date"),
  interviewDate: text("interview_date"),
  deadline: text("deadline"),
  notes: text("notes").notNull().default(""),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

export const pushSubscriptions = sqliteTable("push_subscriptions", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull(),
  endpoint: text("endpoint").notNull(),
  p256dh: text("p256dh").notNull(),
  auth: text("auth").notNull(),
  userAgent: text("user_agent").notNull().default(""),
  createdAt: text("created_at").notNull(),
});

export const notificationSchedules = sqliteTable("notification_schedules", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull(),
  category: text("category").notNull(),
  time: text("time").notNull(),
  daysOfWeekJson: text("days_of_week_json").notNull().default("[1,2,3,4,5]"),
  enabled: integer("enabled", { mode: "boolean" }).notNull().default(true),
  timezone: text("timezone").notNull().default("Europe/Berlin"),
  label: text("label").notNull().default(""),
});
