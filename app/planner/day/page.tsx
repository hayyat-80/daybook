"use client";

import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";

import { AgendaList } from "@/components/planner/AgendaList";
import { DatePicker } from "@/components/ui/DatePicker";
import { useTickingNow } from "@/hooks/usePrayerDay";
import { buildDayAgenda } from "@/services/planner/agenda";
import { formatDisplayDate, parseFlexibleDate } from "@/services/timetable/recurrence";
import { dateKeyFromDate } from "@/services/tracking/prayerLog";
import { useDeadlinesStore } from "@/stores/deadlinesStore";
import { usePlannerStore } from "@/stores/plannerStore";
import { useTimetableStore } from "@/stores/timetableStore";
import type { AgendaItem } from "@/types/planner";

export default function PlannerDayPage() {
  const { t } = useTranslation();
  const now = useTickingNow(60_000);
  const todayKey = dateKeyFromDate(now);
  const [dateDisplay, setDateDisplay] = useState(() => formatDisplayDate(todayKey));
  const dateKey = parseFlexibleDate(dateDisplay) ?? todayKey;

  const tasks = usePlannerStore((s) => s.tasks);
  const categories = usePlannerStore((s) => s.categories);
  const setStatus = usePlannerStore((s) => s.setStatus);
  const postponeTask = usePlannerStore((s) => s.postponeTask);
  const deadlines = useDeadlinesStore((s) => s.items);
  const toggleDeadline = useDeadlinesStore((s) => s.toggleDone);
  const entries = useTimetableStore((s) => s.entries);
  const semesters = useTimetableStore((s) => s.semesters);
  const activeSemesterId = useTimetableStore((s) => s.activeSemesterId);
  const semester = semesters.find((s) => s.id === activeSemesterId) ?? null;
  const activeEntries = useMemo(
    () => entries.filter((e) => e.semesterId === activeSemesterId),
    [entries, activeSemesterId],
  );

  const agenda = useMemo(
    () =>
      buildDayAgenda({
        dateKey,
        tasks,
        deadlines,
        entries: activeEntries,
        semester,
      }),
    [dateKey, tasks, deadlines, activeEntries, semester],
  );

  const timed = agenda.filter((i) => i.startTime);
  const untimed = agenda.filter((i) => !i.startTime && i.status !== "completed");
  const completed = agenda.filter((i) => i.status === "completed");

  async function onToggle(item: AgendaItem) {
    if (item.taskId) {
      const task = tasks.find((t) => t.id === item.taskId);
      if (!task) return;
      await setStatus(item.taskId, task.status === "completed" ? "not_started" : "completed");
      return;
    }
    if (item.sourceType === "study_deadline") await toggleDeadline(item.sourceId);
  }

  function shiftDay(delta: number) {
    const d = new Date(`${dateKey}T12:00:00`);
    d.setDate(d.getDate() + delta);
    setDateDisplay(formatDisplayDate(dateKeyFromDate(d)));
  }

  return (
    <div className="planner-page stack">
      <div className="planner-day-bar rise">
        <button type="button" className="ui-btn ui-btn--ghost" onClick={() => shiftDay(-1)}>
          ‹
        </button>
        <DatePicker value={dateDisplay} onChange={setDateDisplay} todayKey={todayKey} />
        <button type="button" className="ui-btn ui-btn--ghost" onClick={() => shiftDay(1)}>
          ›
        </button>
      </div>

      <section className="planner-panel rise">
        <h2 className="planner-panel__title">{t("planner.day.timeline")}</h2>
        <AgendaList items={timed} categories={categories} onToggle={(item) => void onToggle(item)} />
      </section>

      <section className="planner-panel rise">
        <h2 className="planner-panel__title">{t("planner.day.untimed")}</h2>
        <AgendaList
          items={untimed}
          categories={categories}
          onToggle={(item) => void onToggle(item)}
          emptyLabel={t("planner.day.noUntimed")}
        />
      </section>

      {completed.length > 0 ? (
        <section className="planner-panel rise">
          <h2 className="planner-panel__title">{t("planner.day.completed")}</h2>
          <AgendaList items={completed} categories={categories} onToggle={(item) => void onToggle(item)} />
        </section>
      ) : null}

      <section className="planner-panel rise">
        <h2 className="planner-panel__title">{t("planner.day.postponeHint")}</h2>
        <div className="planner-postpone">
          {tasks
            .filter((task) => task.date === dateKey && task.status !== "completed" && task.status !== "cancelled")
            .slice(0, 6)
            .map((task) => (
              <button
                key={task.id}
                type="button"
                className="ui-btn ui-btn--ghost ui-btn--sm"
                onClick={() => {
                  const next = new Date(`${dateKey}T12:00:00`);
                  next.setDate(next.getDate() + 1);
                  void postponeTask(task.id, dateKeyFromDate(next));
                }}
              >
                {t("planner.day.postpone", { title: task.title })}
              </button>
            ))}
        </div>
      </section>
    </div>
  );
}
