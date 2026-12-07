import type { PlannerCategory } from "@/types/planner";
import { PLANNER_SYSTEM_CATEGORY_KEYS } from "@/types/planner";

const SYSTEM: Omit<PlannerCategory, "id">[] = [
  { key: "university", name: "University", icon: "book", color: "#3D5A80", isSystem: true, sortOrder: 10 },
  { key: "german", name: "German Learning", icon: "speak", color: "#C45C26", isSystem: true, sortOrder: 20 },
  {
    key: "job_applications",
    name: "Job Applications",
    icon: "briefcase",
    color: "#2A6F6F",
    isSystem: true,
    sortOrder: 30,
  },
  {
    key: "career",
    name: "Career Development",
    icon: "growth",
    color: "#5B4B8A",
    isSystem: true,
    sortOrder: 40,
  },
  {
    key: "appointments",
    name: "Appointments",
    icon: "pin",
    color: "#B23A48",
    isSystem: true,
    sortOrder: 50,
  },
  { key: "personal", name: "Personal", icon: "user", color: "#1F7A66", isSystem: true, sortOrder: 60 },
  { key: "shopping", name: "Shopping", icon: "bag", color: "#8B6914", isSystem: true, sortOrder: 70 },
  { key: "travel", name: "Travel", icon: "plane", color: "#3A7CA5", isSystem: true, sortOrder: 80 },
  { key: "social", name: "Social Activities", icon: "people", color: "#A15C7A", isSystem: true, sortOrder: 90 },
  { key: "health", name: "Health and Fitness", icon: "heart", color: "#2E7D4F", isSystem: true, sortOrder: 100 },
  { key: "household", name: "Household", icon: "home", color: "#6B5E4E", isSystem: true, sortOrder: 110 },
  { key: "other", name: "Other", icon: "dot", color: "#6A6A6A", isSystem: true, sortOrder: 120 },
];

export function defaultPlannerCategories(userId: string): PlannerCategory[] {
  return SYSTEM.map((c) => ({
    ...c,
    id: `pcat_${userId}_${c.key}`,
  }));
}

export function isSystemCategoryKey(key: string): boolean {
  return (PLANNER_SYSTEM_CATEGORY_KEYS as readonly string[]).includes(key);
}

export function categoryByKey(
  categories: PlannerCategory[],
  key: string,
): PlannerCategory | undefined {
  return categories.find((c) => c.key === key);
}

export function mergeCategoriesWithDefaults(
  userId: string,
  existing: PlannerCategory[],
): PlannerCategory[] {
  const defaults = defaultPlannerCategories(userId);
  const byKey = new Map(existing.map((c) => [c.key, c]));
  const merged: PlannerCategory[] = [];
  for (const d of defaults) {
    merged.push(byKey.get(d.key) ?? d);
    byKey.delete(d.key);
  }
  for (const custom of byKey.values()) {
    if (!custom.isSystem) merged.push(custom);
  }
  return merged.toSorted((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name));
}
