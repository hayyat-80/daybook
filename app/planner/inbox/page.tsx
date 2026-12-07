"use client";

import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";

import { CategoryChip } from "@/components/planner/CategoryChip";
import { DatePicker } from "@/components/ui/DatePicker";
import { useTickingNow } from "@/hooks/usePrayerDay";
import { formatDisplayDate, parseFlexibleDate } from "@/services/timetable/recurrence";
import { dateKeyFromDate } from "@/services/tracking/prayerLog";
import { usePlannerStore } from "@/stores/plannerStore";

export default function PlannerInboxPage() {
  const { t } = useTranslation();
  const todayKey = dateKeyFromDate(useTickingNow(60_000));
  const tasks = usePlannerStore((s) => s.tasks);
  const categories = usePlannerStore((s) => s.categories);
  const postponeTask = usePlannerStore((s) => s.postponeTask);
  const setStatus = usePlannerStore((s) => s.setStatus);
  const [scheduleId, setScheduleId] = useState<string | null>(null);
  const [dateDisplay, setDateDisplay] = useState(() => formatDisplayDate(todayKey));

  const inbox = useMemo(
    () =>
      tasks.filter(
        (task) =>
          !task.date && task.status !== "completed" && task.status !== "cancelled",
      ),
    [tasks],
  );

  const suggestions = useMemo(
    () =>
      tasks
        .filter(
          (task) =>
            task.status !== "completed" &&
            task.status !== "cancelled" &&
            (!task.date || !task.startTime),
        )
        .slice(0, 5),
    [tasks],
  );

  return (
    <div className="planner-page stack">
      <section className="planner-panel rise">
        <h2 className="planner-panel__title">{t("planner.inbox.title")}</h2>
        <p className="type-caption">{t("planner.inbox.subtitle")}</p>
        {inbox.length === 0 ? (
          <p className="planner-empty">{t("planner.inbox.empty")}</p>
        ) : (
          <ul className="planner-task-list">
            {inbox.map((task) => (
              <li key={task.id} className="planner-task-row">
                <button
                  type="button"
                  className="planner-check"
                  onClick={() => void setStatus(task.id, "completed")}
                  aria-label={t("planner.markDone")}
                />
                <div className="planner-task-row__body">
                  <strong>{task.title}</strong>
                  <div className="planner-task-row__meta">
                    <CategoryChip
                      category={categories.find((c) => c.key === task.categoryKey)}
                      compact
                    />
                  </div>
                </div>
                <button
                  type="button"
                  className="ui-btn ui-btn--primary ui-btn--sm"
                  onClick={() => {
                    setScheduleId(task.id);
                    setDateDisplay(formatDisplayDate(todayKey));
                  }}
                >
                  {t("planner.inbox.schedule")}
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="planner-panel rise">
        <h2 className="planner-panel__title">{t("planner.inbox.suggestions")}</h2>
        <p className="type-caption">{t("planner.inbox.suggestionsHint")}</p>
        <ul className="planner-simple-list">
          {suggestions.map((task) => (
            <li key={task.id}>
              <span>{task.title}</span>
              <span className="type-caption">
                {!task.date ? t("planner.unscheduled") : t("planner.inbox.needsTime")}
              </span>
            </li>
          ))}
        </ul>
      </section>

      {scheduleId ? (
        <div className="planner-sheet">
          <div className="planner-sheet__panel rise">
            <h3>{t("planner.inbox.schedule")}</h3>
            <DatePicker value={dateDisplay} onChange={setDateDisplay} />
            <div className="planner-quick__actions">
              <button type="button" className="ui-btn ui-btn--ghost" onClick={() => setScheduleId(null)}>
                {t("common.cancel")}
              </button>
              <button
                type="button"
                className="ui-btn ui-btn--primary"
                onClick={() => {
                  const key = parseFlexibleDate(dateDisplay);
                  if (key) void postponeTask(scheduleId, key);
                  setScheduleId(null);
                }}
              >
                {t("planner.save")}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
