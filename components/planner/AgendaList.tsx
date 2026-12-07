"use client";

import { useTranslation } from "react-i18next";

import { CategoryChip } from "@/components/planner/CategoryChip";
import type { AgendaItem, PlannerCategory } from "@/types/planner";

type Props = {
  items: AgendaItem[];
  categories: PlannerCategory[];
  onToggle?: (item: AgendaItem) => void;
  onOpen?: (item: AgendaItem) => void;
  emptyLabel?: string;
};

export function AgendaList({ items, categories, onToggle, onOpen, emptyLabel }: Props) {
  const { t } = useTranslation();

  if (items.length === 0) {
    return <p className="planner-empty">{emptyLabel ?? t("planner.emptyDay")}</p>;
  }

  return (
    <ul className="planner-agenda">
      {items.map((item) => {
        const cat = categories.find((c) => c.key === item.categoryKey);
        const done = item.status === "completed";
        const canToggle = Boolean(item.taskId) || item.sourceType === "study_deadline";
        return (
          <li
            key={item.id}
            className={`planner-agenda__item${done ? " is-done" : ""}${item.overlap ? " is-overlap" : ""}`}
          >
            {canToggle ? (
              <button
                type="button"
                className={`planner-check${done ? " is-checked" : ""}`}
                aria-label={done ? t("planner.markOpen") : t("planner.markDone")}
                onClick={() => onToggle?.(item)}
              />
            ) : (
              <span className="planner-check planner-check--locked" aria-hidden />
            )}
            <button
              type="button"
              className="planner-agenda__body"
              onClick={() => onOpen?.(item)}
              disabled={!onOpen || (!item.taskId && item.sourceType !== "study_deadline")}
            >
              <div className="planner-agenda__meta">
                {item.startTime ? (
                  <time className="planner-agenda__time">
                    {item.startTime}
                    {item.endTime ? `–${item.endTime}` : ""}
                  </time>
                ) : (
                  <span className="planner-agenda__time planner-agenda__time--soft">
                    {t("planner.untimed")}
                  </span>
                )}
                {item.durationMinutes ? (
                  <span className="planner-agenda__dur">
                    {t("planner.minutes", { count: item.durationMinutes })}
                  </span>
                ) : null}
                {item.overlap ? (
                  <span className="planner-agenda__warn">{t("planner.overlap")}</span>
                ) : null}
              </div>
              <div className="planner-agenda__title">{item.title}</div>
              <div className="planner-agenda__foot">
                <CategoryChip category={cat} compact />
                {item.location ? <span className="planner-agenda__loc">{item.location}</span> : null}
                {item.sourceType !== "planner" ? (
                  <span className="planner-agenda__src">{t(`planner.source.${item.sourceType}`)}</span>
                ) : null}
              </div>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
