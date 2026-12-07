import { eq } from "drizzle-orm";

import { ensureSchema, getDb } from "@/db/client";
import { plannerCategories, plannerReviews, plannerTasks } from "@/db/schema";
import { assertFreshReplace } from "@/db/repositories/safety";
import { mergeCategoriesWithDefaults } from "@/services/planner/categories";
import type {
  PlannerCategory,
  PlannerRecurrence,
  PlannerReminder,
  PlannerReview,
  PlannerSnapshot,
  PlannerSubtask,
  PlannerTask,
  PlannerPriority,
  PlannerStatus,
  PlannerSourceType,
} from "@/types/planner";

function parseJson<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function rowToTask(row: typeof plannerTasks.$inferSelect): PlannerTask {
  return {
    id: row.id,
    title: row.title,
    description: row.description ?? undefined,
    categoryKey: row.categoryKey,
    date: row.date,
    startTime: row.startTime,
    endTime: row.endTime,
    durationMinutes: row.durationMinutes,
    location: row.location ?? undefined,
    priority: row.priority as PlannerPriority,
    status: row.status as PlannerStatus,
    notes: row.notes ?? undefined,
    url: row.url ?? undefined,
    subtasks: parseJson<PlannerSubtask[]>(row.subtasksJson, []),
    reminders: parseJson<PlannerReminder[]>(row.remindersJson, []),
    recurrence: parseJson<PlannerRecurrence>(row.recurrenceJson, { kind: "none" }),
    sourceType: (row.sourceType as PlannerSourceType) || "planner",
    sourceId: row.sourceId,
    completedAt: row.completedAt,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

function rowToCategory(row: typeof plannerCategories.$inferSelect): PlannerCategory {
  return {
    id: row.id,
    key: row.key,
    name: row.name,
    icon: row.icon,
    color: row.color,
    isSystem: row.isSystem,
    sortOrder: row.sortOrder,
  };
}

function rowToReview(row: typeof plannerReviews.$inferSelect): PlannerReview {
  const payload = parseJson<{
    topPriorities?: string[];
    completedNotes?: string;
    missedNotes?: string;
    carryForwardIds?: string[];
    tomorrowFocus?: string;
  }>(row.payloadJson, {});
  return {
    id: row.id,
    dateKey: row.dateKey,
    kind: row.kind as PlannerReview["kind"],
    topPriorities: payload.topPriorities ?? [],
    completedNotes: payload.completedNotes ?? "",
    missedNotes: payload.missedNotes ?? "",
    carryForwardIds: payload.carryForwardIds ?? [],
    tomorrowFocus: payload.tomorrowFocus ?? "",
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

export async function getPlanner(userId: string): Promise<PlannerSnapshot> {
  await ensureSchema();
  const db = getDb();
  const [catRows, taskRows, reviewRows] = await Promise.all([
    db.select().from(plannerCategories).where(eq(plannerCategories.userId, userId)),
    db.select().from(plannerTasks).where(eq(plannerTasks.userId, userId)),
    db.select().from(plannerReviews).where(eq(plannerReviews.userId, userId)),
  ]);

  return {
    categories: mergeCategoriesWithDefaults(userId, catRows.map(rowToCategory)),
    tasks: taskRows.map(rowToTask).toSorted((a, b) => {
      const ad = a.date ?? "9999";
      const bd = b.date ?? "9999";
      return ad.localeCompare(bd) || (a.startTime ?? "").localeCompare(b.startTime ?? "");
    }),
    reviews: reviewRows.map(rowToReview),
  };
}

export async function savePlanner(
  userId: string,
  snapshot: PlannerSnapshot,
  knownCount = 0,
): Promise<void> {
  await ensureSchema();
  const db = getDb();
  const existing = await db
    .select({ id: plannerTasks.id })
    .from(plannerTasks)
    .where(eq(plannerTasks.userId, userId));
  assertFreshReplace({
    resource: "planner",
    existingCount: existing.length,
    knownCount,
    incomingCount: snapshot.tasks.length,
  });

  await db.delete(plannerCategories).where(eq(plannerCategories.userId, userId));
  await db.delete(plannerTasks).where(eq(plannerTasks.userId, userId));
  await db.delete(plannerReviews).where(eq(plannerReviews.userId, userId));

  if (snapshot.categories.length > 0) {
    await db.insert(plannerCategories).values(
      snapshot.categories.map((c) => ({
        id: c.id,
        userId,
        key: c.key,
        name: c.name,
        icon: c.icon,
        color: c.color,
        isSystem: c.isSystem,
        sortOrder: c.sortOrder,
      })),
    );
  }

  if (snapshot.tasks.length > 0) {
    await db.insert(plannerTasks).values(
      snapshot.tasks.map((t) => ({
        id: t.id,
        userId,
        title: t.title,
        description: t.description ?? null,
        categoryKey: t.categoryKey,
        date: t.date,
        startTime: t.startTime,
        endTime: t.endTime,
        durationMinutes: t.durationMinutes,
        location: t.location ?? null,
        priority: t.priority,
        status: t.status,
        notes: t.notes ?? null,
        url: t.url ?? null,
        subtasksJson: JSON.stringify(t.subtasks ?? []),
        remindersJson: JSON.stringify(t.reminders ?? []),
        recurrenceJson: JSON.stringify(t.recurrence ?? { kind: "none" }),
        sourceType: t.sourceType,
        sourceId: t.sourceId,
        completedAt: t.completedAt,
        createdAt: t.createdAt,
        updatedAt: t.updatedAt,
      })),
    );
  }

  if (snapshot.reviews.length > 0) {
    await db.insert(plannerReviews).values(
      snapshot.reviews.map((r) => ({
        id: r.id,
        userId,
        dateKey: r.dateKey,
        kind: r.kind,
        payloadJson: JSON.stringify({
          topPriorities: r.topPriorities,
          completedNotes: r.completedNotes,
          missedNotes: r.missedNotes,
          carryForwardIds: r.carryForwardIds,
          tomorrowFocus: r.tomorrowFocus,
        }),
        createdAt: r.createdAt,
        updatedAt: r.updatedAt,
      })),
    );
  }
}
