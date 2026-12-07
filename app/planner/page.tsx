"use client";

import Link from "next/link";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";

import { AgendaList } from "@/components/planner/AgendaList";
import { useTickingNow } from "@/hooks/usePrayerDay";
import { buildDayAgenda, topPriorities } from "@/services/planner/agenda";
import { dateKeyFromDate } from "@/services/tracking/prayerLog";
import { useDeadlinesStore } from "@/stores/deadlinesStore";
import { usePlannerStore } from "@/stores/plannerStore";
import { useTimetableStore } from "@/stores/timetableStore";
import type { AgendaItem } from "@/types/planner";

export default function PlannerDashboardPage() {
  const { t } = useTranslation();
  const now = useTickingNow(60_000);
  const today = dateKeyFromDate(now);
  const tasks = usePlannerStore((s) => s.tasks);
  const categories = usePlannerStore((s) => s.categories);
  const setStatus = usePlannerStore((s) => s.setStatus);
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
        dateKey: today,
        tasks,
        deadlines,
        entries: activeEntries,
        semester,
      }),
    [today, tasks, deadlines, activeEntries, semester],
  );

  const priorities = useMemo(() => topPriorities(tasks, today, 3), [tasks, today]);
  const upcomingReminders = useMemo(() => {
    return tasks
      .filter((t) => t.status !== "completed" && t.status !== "cancelled" && t.date && t.date >= today)
      .filter((t) => t.reminders.length > 0)
      .toSorted((a, b) => (a.date ?? "").localeCompare(b.date ?? "") || (a.startTime ?? "").localeCompare(b.startTime ?? ""))
      .slice(0, 4);
  }, [tasks, today]);

  const overdue = useMemo(
    () =>
      tasks.filter(
        (t) => t.status !== "completed" && t.status !== "cancelled" && t.date && t.date < today,
      ),
    [tasks, today],
  );

  async function onToggle(item: AgendaItem) {
    if (item.taskId) {
      const task = tasks.find((t) => t.id === item.taskId);
      if (!task) return;
      await setStatus(item.taskId, task.status === "completed" ? "not_started" : "completed");
      return;
    }
    if (item.sourceType === "study_deadline") {
      await toggleDeadline(item.sourceId);
    }
  }

  return (
    <div className="planner-page stack">
      <section className="planner-panel rise">
        <div className="planner-panel__head">
          <h2 className="planner-panel__title">{t("planner.dashboard.priorities")}</h2>
          <Link href="/planner/day" className="planner-panel__link">
            {t("planner.dashboard.openDay")}
          </Link>
        </div>
        {priorities.length === 0 ? (
          <p className="planner-empty">{t("planner.dashboard.noPriorities")}</p>
        ) : (
          <ol className="planner-priority-list">
            {priorities.map((task, i) => (
              <li key={task.id}>
                <span className="planner-priority-list__n">{i + 1}</span>
                <div>
                  <strong>{task.title}</strong>
                  <p className="type-caption">
                    {task.date ?? t("planner.unscheduled")}
                    {task.startTime ? ` · ${task.startTime}` : ""}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        )}
      </section>

      {overdue.length > 0 ? (
        <section className="planner-panel planner-panel--warn rise">
          <h2 className="planner-panel__title">{t("planner.dashboard.overdue", { count: overdue.length })}</h2>
          <ul className="planner-simple-list">
            {overdue.slice(0, 5).map((task) => (
              <li key={task.id}>
                <button type="button" onClick={() => void setStatus(task.id, "completed")}>
                  {task.title}
                </button>
                <span className="type-caption">{task.date}</span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className="planner-panel rise">
        <div className="planner-panel__head">
          <h2 className="planner-panel__title">{t("planner.dashboard.today")}</h2>
          <span className="type-caption">{t("planner.dashboard.items", { count: agenda.length })}</span>
        </div>
        <AgendaList items={agenda.slice(0, 8)} categories={categories} onToggle={(item) => void onToggle(item)} />
      </section>

      <section className="planner-panel rise">
        <h2 className="planner-panel__title">{t("planner.dashboard.reminders")}</h2>
        {upcomingReminders.length === 0 ? (
          <p className="planner-empty">{t("planner.dashboard.noReminders")}</p>
        ) : (
          <ul className="planner-simple-list">
            {upcomingReminders.map((task) => (
              <li key={task.id}>
                <span>{task.title}</span>
                <span className="type-caption">
                  {task.date}
                  {task.startTime ? ` · ${task.startTime}` : ""}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="planner-quick-links">
        <Link href="/planner/inbox" className="ui-btn ui-btn--ghost">
          {t("planner.nav.inbox")}
        </Link>
        <Link href="/planner/review" className="ui-btn ui-btn--ghost">
          {t("planner.nav.review")}
        </Link>
        <Link href="/planner/settings" className="ui-btn ui-btn--ghost">
          {t("planner.nav.settings")}
        </Link>
      </div>
    </div>
  );
}
