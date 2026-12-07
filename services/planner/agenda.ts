import dayjs from "dayjs";

import { occurrencesForDate } from "@/services/timetable/recurrence";
import type { StudyDeadline } from "@/types/deadlines";
import type {
  AgendaItem,
  PlannerPriority,
  PlannerStatus,
  PlannerTask,
} from "@/types/planner";
import type { Semester, TimetableEntry } from "@/types/timetable";

function minutesBetween(start: string, end: string): number | null {
  const [sh, sm] = start.split(":").map(Number);
  const [eh, em] = end.split(":").map(Number);
  const diff = eh * 60 + em - (sh * 60 + sm);
  return diff > 0 ? diff : null;
}

function parseMinutes(t: string | null): number | null {
  if (!t) return null;
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
}

function rangesOverlap(
  aStart: number | null,
  aEnd: number | null,
  bStart: number | null,
  bEnd: number | null,
): boolean {
  if (aStart == null || bStart == null) return false;
  const aE = aEnd ?? aStart + 30;
  const bE = bEnd ?? bStart + 30;
  return aStart < bE && bStart < aE;
}

function taskToAgenda(task: PlannerTask): AgendaItem {
  return {
    id: `task:${task.id}`,
    title: task.title,
    date: task.date,
    startTime: task.startTime,
    endTime: task.endTime,
    durationMinutes:
      task.durationMinutes ??
      (task.startTime && task.endTime ? minutesBetween(task.startTime, task.endTime) : null),
    location: task.location,
    categoryKey: task.categoryKey,
    priority: task.priority,
    status: task.status,
    sourceType: task.sourceType === "planner" ? "planner" : task.sourceType,
    sourceId: task.sourceId ?? task.id,
    taskId: task.id,
  };
}

function deadlineToAgenda(d: StudyDeadline): AgendaItem {
  return {
    id: `deadline:${d.id}`,
    title: d.title,
    date: d.dueDate,
    startTime: null,
    endTime: null,
    durationMinutes: null,
    location: undefined,
    categoryKey: "university",
    priority: "high",
    status: d.done ? "completed" : "not_started",
    sourceType: "study_deadline",
    sourceId: d.id,
    taskId: null,
    color: "#3D5A80",
  };
}

export function markOverlaps(items: AgendaItem[]): AgendaItem[] {
  const timed = items.filter((i) => i.startTime && i.status !== "cancelled");
  const overlapIds = new Set<string>();
  for (let i = 0; i < timed.length; i++) {
    for (let j = i + 1; j < timed.length; j++) {
      const a = timed[i];
      const b = timed[j];
      if (
        rangesOverlap(
          parseMinutes(a.startTime),
          parseMinutes(a.endTime),
          parseMinutes(b.startTime),
          parseMinutes(b.endTime),
        )
      ) {
        overlapIds.add(a.id);
        overlapIds.add(b.id);
      }
    }
  }
  return items.map((item) => (overlapIds.has(item.id) ? { ...item, overlap: true } : item));
}

export function sortAgenda(items: AgendaItem[]): AgendaItem[] {
  return items.toSorted((a, b) => {
    if (a.status === "completed" && b.status !== "completed") return 1;
    if (b.status === "completed" && a.status !== "completed") return -1;
    if (a.startTime && b.startTime) return a.startTime.localeCompare(b.startTime);
    if (a.startTime) return -1;
    if (b.startTime) return 1;
    const pRank: Record<PlannerPriority, number> = { urgent: 0, high: 1, medium: 2, low: 3 };
    return pRank[a.priority] - pRank[b.priority] || a.title.localeCompare(b.title);
  });
}

/** Build today's agenda: planner tasks + classes + study deadlines (no duplicates). */
export function buildDayAgenda(input: {
  dateKey: string;
  tasks: PlannerTask[];
  deadlines: StudyDeadline[];
  entries: TimetableEntry[];
  semester: Semester | null;
}): AgendaItem[] {
  const { dateKey, tasks, deadlines, entries, semester } = input;

  const linkedDeadlineIds = new Set(
    tasks
      .filter((t) => t.sourceType === "study_deadline" && t.sourceId)
      .map((t) => t.sourceId as string),
  );

  const plannerItems = tasks
    .filter((t) => t.date === dateKey && t.status !== "cancelled")
    .map(taskToAgenda);

  const classItems: AgendaItem[] = occurrencesForDate(
    entries,
    dateKey,
    semester?.breaks,
  ).map((occ) => ({
    id: `class:${occ.sessionId}:${occ.dateKey}`,
    title: occ.title,
    date: occ.dateKey,
    startTime: occ.startTime,
    endTime: occ.endTime,
    durationMinutes: minutesBetween(occ.startTime, occ.endTime),
    location: occ.room || undefined,
    categoryKey: "university",
    priority: "medium" as PlannerPriority,
    status: "not_started" as PlannerStatus,
    sourceType: "class" as const,
    sourceId: occ.sessionId,
    taskId: null,
    color: occ.color,
  }));

  const deadlineItems = deadlines
    .filter((d) => d.dueDate === dateKey && !linkedDeadlineIds.has(d.id))
    .map(deadlineToAgenda);

  return markOverlaps(sortAgenda([...plannerItems, ...classItems, ...deadlineItems]));
}

export function buildRangeAgenda(input: {
  from: string;
  to: string;
  tasks: PlannerTask[];
  deadlines: StudyDeadline[];
  entries: TimetableEntry[];
  semester: Semester | null;
}): AgendaItem[] {
  const items: AgendaItem[] = [];
  let cursor = dayjs(input.from);
  const end = dayjs(input.to);
  while (!cursor.isAfter(end, "day")) {
    const dateKey = cursor.format("YYYY-MM-DD");
    items.push(
      ...buildDayAgenda({
        dateKey,
        tasks: input.tasks,
        deadlines: input.deadlines,
        entries: input.entries,
        semester: input.semester,
      }),
    );
    cursor = cursor.add(1, "day");
  }
  return items;
}

export function topPriorities(tasks: PlannerTask[], dateKey: string, limit = 3): PlannerTask[] {
  const open = tasks.filter(
    (t) =>
      t.status !== "completed" &&
      t.status !== "cancelled" &&
      (t.date === dateKey || t.date === null || t.date < dateKey),
  );
  const rank: Record<PlannerPriority, number> = { urgent: 0, high: 1, medium: 2, low: 3 };
  return open
    .toSorted((a, b) => {
      const overdueA = a.date && a.date < dateKey ? 0 : 1;
      const overdueB = b.date && b.date < dateKey ? 0 : 1;
      return overdueA - overdueB || rank[a.priority] - rank[b.priority];
    })
    .slice(0, limit);
}

export function productivityStats(
  tasks: PlannerTask[],
  from: string,
  to: string,
  today = to,
) {
  const inRange = tasks.filter((t) => {
    const d = t.completedAt?.slice(0, 10) ?? t.date;
    return d && d >= from && d <= to;
  });
  const completed = inRange.filter((t) => t.status === "completed").length;
  const cancelled = inRange.filter((t) => t.status === "cancelled").length;
  const total = inRange.length;
  const open = tasks.filter(
    (t) => t.status !== "completed" && t.status !== "cancelled" && t.date && t.date >= from && t.date <= to,
  ).length;
  const overdue = tasks.filter(
    (t) => t.status !== "completed" && t.status !== "cancelled" && t.date && t.date < today,
  ).length;
  return {
    completed,
    cancelled,
    total,
    open,
    overdue,
    completionRate: total === 0 ? 0 : Math.round((completed / total) * 100),
  };
}
