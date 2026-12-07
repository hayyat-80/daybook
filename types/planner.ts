/** Built-in category keys — custom categories use free-form ids. */
export const PLANNER_SYSTEM_CATEGORY_KEYS = [
  "university",
  "german",
  "job_applications",
  "career",
  "appointments",
  "personal",
  "shopping",
  "travel",
  "social",
  "health",
  "household",
  "other",
] as const;

export type PlannerSystemCategoryKey = (typeof PLANNER_SYSTEM_CATEGORY_KEYS)[number];

export type PlannerPriority = "low" | "medium" | "high" | "urgent";
export type PlannerStatus = "not_started" | "in_progress" | "completed" | "cancelled";

/** Origin of a linked item — avoid duplicating module records. */
export type PlannerSourceType =
  | "planner"
  | "study_deadline"
  | "class"
  | "german"
  | "job_application"
  | "career";

export type PlannerRecurrence =
  | { kind: "none" }
  | { kind: "daily" }
  | { kind: "weekly"; weekdays: number[] }
  | { kind: "monthly"; dayOfMonth: number };

export type PlannerSubtask = {
  id: string;
  title: string;
  done: boolean;
};

export type PlannerReminder = {
  id: string;
  /** Minutes before start (or due) time. */
  minutesBefore: number;
  label?: string;
};

export type PlannerCategory = {
  id: string;
  /** Stable key for system categories; custom use id. */
  key: string;
  name: string;
  icon: string;
  color: string;
  isSystem: boolean;
  sortOrder: number;
};

export type PlannerTask = {
  id: string;
  title: string;
  description?: string;
  categoryKey: string;
  /** YYYY-MM-DD — null = unscheduled / inbox */
  date: string | null;
  /** HH:mm */
  startTime: string | null;
  endTime: string | null;
  /** Minutes; derived or explicit */
  durationMinutes: number | null;
  location?: string;
  priority: PlannerPriority;
  status: PlannerStatus;
  notes?: string;
  url?: string;
  subtasks: PlannerSubtask[];
  reminders: PlannerReminder[];
  recurrence: PlannerRecurrence;
  sourceType: PlannerSourceType;
  sourceId: string | null;
  createdAt: string;
  updatedAt: string;
  completedAt: string | null;
};

export type PlannerTaskDraft = {
  title: string;
  description: string;
  categoryKey: string;
  date: string;
  startTime: string;
  endTime: string;
  durationMinutes: string;
  location: string;
  priority: PlannerPriority;
  status: PlannerStatus;
  notes: string;
  url: string;
  subtasks: PlannerSubtask[];
  reminders: PlannerReminder[];
  recurrence: PlannerRecurrence;
};

export type PlannerReviewKind = "morning" | "evening";

export type PlannerReview = {
  id: string;
  dateKey: string;
  kind: PlannerReviewKind;
  topPriorities: string[];
  completedNotes: string;
  missedNotes: string;
  carryForwardIds: string[];
  tomorrowFocus: string;
  createdAt: string;
  updatedAt: string;
};

export type PlannerSnapshot = {
  categories: PlannerCategory[];
  tasks: PlannerTask[];
  reviews: PlannerReview[];
};

/** Unified agenda row for My Day / Calendar (may be virtual from Studies). */
export type AgendaItem = {
  id: string;
  title: string;
  date: string | null;
  startTime: string | null;
  endTime: string | null;
  durationMinutes: number | null;
  location?: string;
  categoryKey: string;
  priority: PlannerPriority;
  status: PlannerStatus;
  sourceType: PlannerSourceType;
  sourceId: string;
  /** Editable native planner task id, if any */
  taskId: string | null;
  color?: string;
  overlap?: boolean;
};

export type ParsedPlannerInput = {
  title: string;
  date: string | null;
  startTime: string | null;
  endTime: string | null;
  durationMinutes: number | null;
  categoryKey: string;
  location: string | null;
  priority: PlannerPriority;
  notes: string | null;
  reminders: PlannerReminder[];
  recurrence: PlannerRecurrence;
  confidence: number;
};
