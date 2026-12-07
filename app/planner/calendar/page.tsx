"use client";

import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";

import { AgendaList } from "@/components/planner/AgendaList";
import { QuickAddModal } from "@/components/planner/QuickAdd";
import { useTickingNow } from "@/hooks/usePrayerDay";
import { buildDayAgenda, buildRangeAgenda } from "@/services/planner/agenda";
import { formatDisplayDate, monthDateKeys, shiftMonth } from "@/services/timetable/recurrence";
import { dateKeyFromDate } from "@/services/tracking/prayerLog";
import { useDeadlinesStore } from "@/stores/deadlinesStore";
import { usePlannerStore } from "@/stores/plannerStore";
import { useTimetableStore } from "@/stores/timetableStore";
import type { AgendaItem } from "@/types/planner";

type View = "day" | "week" | "month";

function startOfWeek(dateKey: string): string {
  const d = new Date(`${dateKey}T12:00:00`);
  const day = (d.getDay() + 6) % 7;
  d.setDate(d.getDate() - day);
  return dateKeyFromDate(d);
}

function addDays(dateKey: string, n: number): string {
  const d = new Date(`${dateKey}T12:00:00`);
  d.setDate(d.getDate() + n);
  return dateKeyFromDate(d);
}

export default function PlannerCalendarPage() {
  const { t, i18n } = useTranslation();
  const today = dateKeyFromDate(useTickingNow(60_000));
  const [view, setView] = useState<View>("month");
  const [selected, setSelected] = useState(today);
  const [monthAnchor, setMonthAnchor] = useState(() => `${today.slice(0, 8)}01`);
  const [addOpen, setAddOpen] = useState(false);
  const [addSession, setAddSession] = useState(0);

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

  const weekStart = startOfWeek(selected);
  const weekKeys = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
  const monthKeys = monthDateKeys(monthAnchor);

  const busyCounts = useMemo(() => {
    const map = new Map<string, number>();
    const from = view === "month" ? monthKeys[0] : weekKeys[0];
    const to = view === "month" ? monthKeys[monthKeys.length - 1] : weekKeys[6];
    if (!from || !to) return map;
    const items = buildRangeAgenda({
      from,
      to,
      tasks,
      deadlines,
      entries: activeEntries,
      semester,
    });
    for (const item of items) {
      if (!item.date || item.status === "cancelled") continue;
      map.set(item.date, (map.get(item.date) ?? 0) + 1);
    }
    return map;
  }, [view, monthKeys, weekKeys, tasks, deadlines, activeEntries, semester]);

  const dayAgenda = useMemo(
    () =>
      buildDayAgenda({
        dateKey: selected,
        tasks,
        deadlines,
        entries: activeEntries,
        semester,
      }),
    [selected, tasks, deadlines, activeEntries, semester],
  );

  let locale = "en-US";
  if (i18n.language === "ar") locale = "ar";
  else if (i18n.language === "de") locale = "de-DE";

  const monthLabel = new Date(`${monthAnchor}T12:00:00`).toLocaleDateString(locale, {
    month: "long",
    year: "numeric",
  });

  async function onToggle(item: AgendaItem) {
    if (item.taskId) {
      const task = tasks.find((t) => t.id === item.taskId);
      if (!task) return;
      await setStatus(item.taskId, task.status === "completed" ? "not_started" : "completed");
      return;
    }
    if (item.sourceType === "study_deadline") await toggleDeadline(item.sourceId);
  }

  const gridKeys = view === "week" ? weekKeys : view === "month" ? monthKeys : [selected];

  return (
    <div className="planner-page stack">
      <div className="segmented rise" role="tablist">
        {(["day", "week", "month"] as View[]).map((v) => (
          <button
            key={v}
            type="button"
            className={`segmented__item${view === v ? " is-active" : ""}`}
            onClick={() => setView(v)}
          >
            {t(`planner.calendar.${v}`)}
          </button>
        ))}
      </div>

      {view === "month" ? (
        <div className="planner-cal-nav rise">
          <button type="button" className="ui-btn ui-btn--ghost" onClick={() => setMonthAnchor(shiftMonth(monthAnchor, -1))}>
            ‹
          </button>
          <strong>{monthLabel}</strong>
          <button type="button" className="ui-btn ui-btn--ghost" onClick={() => setMonthAnchor(shiftMonth(monthAnchor, 1))}>
            ›
          </button>
        </div>
      ) : null}

      <div className={`planner-cal-grid planner-cal-grid--${view} rise`}>
        {view !== "day"
          ? ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => (
              <div key={d} className="planner-cal-grid__dow">
                {d}
              </div>
            ))
          : null}
        {gridKeys.map((key) => {
          const count = busyCounts.get(key) ?? 0;
          const inMonth = view !== "month" || key.startsWith(monthAnchor.slice(0, 7));
          return (
            <button
              key={key}
              type="button"
              className={`planner-cal-cell${key === selected ? " is-selected" : ""}${key === today ? " is-today" : ""}${!inMonth ? " is-muted" : ""}`}
              onClick={() => {
                setSelected(key);
                if (view === "month" || view === "week") setView("day");
              }}
              onDoubleClick={() => {
                setSelected(key);
                setAddSession((n) => n + 1);
                setAddOpen(true);
              }}
            >
              <span className="planner-cal-cell__day">{Number(key.slice(8))}</span>
              {count > 0 ? <span className="planner-cal-cell__busy" data-level={Math.min(count, 4)} /> : null}
            </button>
          );
        })}
      </div>

      <section className="planner-panel rise">
        <div className="planner-panel__head">
          <h2 className="planner-panel__title">{formatDisplayDate(selected)}</h2>
          <button
            type="button"
            className="ui-btn ui-btn--primary ui-btn--sm"
            onClick={() => {
              setAddSession((n) => n + 1);
              setAddOpen(true);
            }}
          >
            {t("planner.calendar.addOnDate")}
          </button>
        </div>
        <AgendaList items={dayAgenda} categories={categories} onToggle={(item) => void onToggle(item)} />
      </section>

      {addOpen ? (
        <QuickAddModal
          key={addSession}
          open
          onClose={() => setAddOpen(false)}
          initialDate={formatDisplayDate(selected)}
        />
      ) : null}
    </div>
  );
}
