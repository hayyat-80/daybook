"use client";

import type { PlannerCategory } from "@/types/planner";

export function CategoryChip({
  category,
  compact = false,
}: {
  category: PlannerCategory | undefined;
  compact?: boolean;
}) {
  if (!category) return null;
  return (
    <span
      className={`planner-cat${compact ? " planner-cat--compact" : ""}`}
      style={{ ["--cat" as string]: category.color }}
    >
      <span className="planner-cat__dot" aria-hidden />
      {category.name}
    </span>
  );
}
