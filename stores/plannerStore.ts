import { create } from "zustand";

import { canPersistToRemote } from "@/services/persistence/loadResult";
import { loadPlanner, savePlanner } from "@/services/persistence/storage";
import { defaultPlannerCategories, mergeCategoriesWithDefaults } from "@/services/planner/categories";
import { createId, parseFlexibleDate } from "@/services/timetable/recurrence";
import type {
  PlannerCategory,
  PlannerRecurrence,
  PlannerReminder,
  PlannerReview,
  PlannerSnapshot,
  PlannerStatus,
  PlannerSubtask,
  PlannerTask,
  PlannerTaskDraft,
  PlannerPriority,
} from "@/types/planner";

type PlannerState = {
  hydrated: boolean;
  canPersist: boolean;
  knownCount: number;
  categories: PlannerCategory[];
  tasks: PlannerTask[];
  reviews: PlannerReview[];
  hydrate: () => Promise<void>;
  addTask: (draft: Partial<PlannerTaskDraft> & { title: string }) => Promise<PlannerTask | null>;
  updateTask: (id: string, patch: Partial<PlannerTask>) => Promise<void>;
  setStatus: (id: string, status: PlannerStatus) => Promise<void>;
  removeTask: (id: string) => Promise<void>;
  postponeTask: (id: string, date: string) => Promise<void>;
  addCategory: (name: string, color?: string) => Promise<void>;
  removeCategory: (id: string) => Promise<void>;
  saveReview: (review: Omit<PlannerReview, "id" | "createdAt" | "updatedAt"> & { id?: string }) => Promise<void>;
};

function emptyDraftDefaults(): PlannerTaskDraft {
  return {
    title: "",
    description: "",
    categoryKey: "personal",
    date: "",
    startTime: "",
    endTime: "",
    durationMinutes: "",
    location: "",
    priority: "medium",
    status: "not_started",
    notes: "",
    url: "",
    subtasks: [],
    reminders: [],
    recurrence: { kind: "none" },
  };
}

function draftToTask(draft: Partial<PlannerTaskDraft> & { title: string }, existing?: PlannerTask): PlannerTask {
  const base = emptyDraftDefaults();
  const merged = { ...base, ...draft };
  const now = new Date().toISOString();
  const duration =
    merged.durationMinutes.trim() !== ""
      ? Number(merged.durationMinutes)
      : (existing?.durationMinutes ?? null);
  return {
    id: existing?.id ?? createId("pt"),
    title: merged.title.trim(),
    description: merged.description.trim() || undefined,
    categoryKey: merged.categoryKey || "personal",
    date: merged.date.trim() ? parseFlexibleDate(merged.date.trim()) : null,
    startTime: merged.startTime.trim() || null,
    endTime: merged.endTime.trim() || null,
    durationMinutes: Number.isFinite(duration as number) ? (duration as number) : null,
    location: merged.location.trim() || undefined,
    priority: merged.priority,
    status: merged.status,
    notes: merged.notes.trim() || undefined,
    url: merged.url.trim() || undefined,
    subtasks: merged.subtasks,
    reminders: merged.reminders,
    recurrence: merged.recurrence,
    sourceType: existing?.sourceType ?? "planner",
    sourceId: existing?.sourceId ?? null,
    completedAt: merged.status === "completed" ? (existing?.completedAt ?? now) : null,
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  };
}

async function persist(snapshot: PlannerSnapshot) {
  const { canPersist, knownCount } = usePlannerStore.getState();
  if (!canPersist) return;
  await savePlanner(snapshot, knownCount);
  usePlannerStore.setState({ knownCount: snapshot.tasks.length });
}

function snapshotFromState(get: () => PlannerState): PlannerSnapshot {
  const s = get();
  return { categories: s.categories, tasks: s.tasks, reviews: s.reviews };
}

export const usePlannerStore = create<PlannerState>((set, get) => ({
  hydrated: false,
  canPersist: false,
  knownCount: 0,
  categories: defaultPlannerCategories("local"),
  tasks: [],
  reviews: [],

  hydrate: async () => {
    const loaded = await loadPlanner();
    if (!loaded) {
      set({
        hydrated: true,
        canPersist: false,
        knownCount: 0,
        categories: defaultPlannerCategories("local"),
        tasks: [],
        reviews: [],
      });
      return;
    }
    const categories = mergeCategoriesWithDefaults("local", loaded.data.categories ?? []);
    const tasks = loaded.data.tasks ?? [];
    set({
      hydrated: true,
      canPersist: canPersistToRemote(loaded.source),
      knownCount: tasks.length,
      categories,
      tasks,
      reviews: loaded.data.reviews ?? [],
    });
  },

  addTask: async (draft) => {
    if (!draft.title.trim()) return null;
    const task = draftToTask(draft);
    const tasks = [...get().tasks, task];
    set({ tasks });
    await persist(snapshotFromState(get));
    return task;
  },

  updateTask: async (id, patch) => {
    const now = new Date().toISOString();
    const tasks = get().tasks.map((t) => {
      if (t.id !== id) return t;
      const next: PlannerTask = { ...t, ...patch, updatedAt: now };
      if (patch.status === "completed" && t.status !== "completed") {
        next.completedAt = now;
      }
      if (patch.status && patch.status !== "completed") {
        next.completedAt = null;
      }
      return next;
    });
    set({ tasks });
    await persist(snapshotFromState(get));
  },

  setStatus: async (id, status) => {
    await get().updateTask(id, { status });
  },

  removeTask: async (id) => {
    const tasks = get().tasks.filter((t) => t.id !== id);
    set({ tasks });
    await persist(snapshotFromState(get));
  },

  postponeTask: async (id, date) => {
    await get().updateTask(id, { date });
  },

  addCategory: async (name, color = "#6A6A6A") => {
    const trimmed = name.trim();
    if (!trimmed) return;
    const key = `custom_${trimmed.toLowerCase().replace(/[^a-z0-9]+/g, "_")}_${Date.now().toString(36)}`;
    const category: PlannerCategory = {
      id: createId("pcat"),
      key,
      name: trimmed,
      icon: "dot",
      color,
      isSystem: false,
      sortOrder: 500 + get().categories.length,
    };
    const categories = [...get().categories, category];
    set({ categories });
    await persist(snapshotFromState(get));
  },

  removeCategory: async (id) => {
    const target = get().categories.find((c) => c.id === id);
    if (!target || target.isSystem) return;
    const categories = get().categories.filter((c) => c.id !== id);
    const tasks = get().tasks.map((task) =>
      task.categoryKey === target.key ? { ...task, categoryKey: "personal" } : task,
    );
    set({ categories, tasks });
    await persist(snapshotFromState(get));
  },

  saveReview: async (review) => {
    const now = new Date().toISOString();
    const existing = get().reviews.find(
      (r) => r.dateKey === review.dateKey && r.kind === review.kind,
    );
    const next: PlannerReview = {
      id: review.id ?? existing?.id ?? createId("prev"),
      dateKey: review.dateKey,
      kind: review.kind,
      topPriorities: review.topPriorities,
      completedNotes: review.completedNotes,
      missedNotes: review.missedNotes,
      carryForwardIds: review.carryForwardIds,
      tomorrowFocus: review.tomorrowFocus,
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
    };
    const reviews = [
      ...get().reviews.filter((r) => !(r.dateKey === next.dateKey && r.kind === next.kind)),
      next,
    ];
    set({ reviews });
    await persist(snapshotFromState(get));
  },
}));

export function taskFromParsed(parsed: {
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
  subtasks?: PlannerSubtask[];
}): Partial<PlannerTaskDraft> & { title: string } {
  return {
    title: parsed.title,
    description: "",
    categoryKey: parsed.categoryKey,
    date: parsed.date ?? "",
    startTime: parsed.startTime ?? "",
    endTime: parsed.endTime ?? "",
    durationMinutes: parsed.durationMinutes != null ? String(parsed.durationMinutes) : "",
    location: parsed.location ?? "",
    priority: parsed.priority,
    status: "not_started",
    notes: parsed.notes ?? "",
    url: "",
    subtasks: parsed.subtasks ?? [],
    reminders: parsed.reminders,
    recurrence: parsed.recurrence,
  };
}
