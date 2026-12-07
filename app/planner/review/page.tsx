"use client";

import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";

import { Field, TextArea, TextInput } from "@/components/ui/Field";
import { useTickingNow } from "@/hooks/usePrayerDay";
import { productivityStats, topPriorities } from "@/services/planner/agenda";
import { dateKeyFromDate } from "@/services/tracking/prayerLog";
import { usePlannerStore } from "@/stores/plannerStore";

function addDays(dateKey: string, n: number): string {
  const d = new Date(`${dateKey}T12:00:00`);
  d.setDate(d.getDate() + n);
  return dateKeyFromDate(d);
}

export default function PlannerReviewPage() {
  const { t } = useTranslation();
  const today = dateKeyFromDate(useTickingNow(60_000));
  const tasks = usePlannerStore((s) => s.tasks);
  const reviews = usePlannerStore((s) => s.reviews);
  const saveReview = usePlannerStore((s) => s.saveReview);
  const postponeTask = usePlannerStore((s) => s.postponeTask);

  const morning = reviews.find((r) => r.dateKey === today && r.kind === "morning");
  const evening = reviews.find((r) => r.dateKey === today && r.kind === "evening");

  const priorities = useMemo(() => topPriorities(tasks, today, 3), [tasks, today]);
  const weekFrom = addDays(today, -6);
  const stats = useMemo(
    () => productivityStats(tasks, weekFrom, today, today),
    [tasks, weekFrom, today],
  );

  const completedToday = tasks.filter(
    (task) => task.status === "completed" && (task.completedAt?.slice(0, 10) === today || task.date === today),
  );
  const missed = tasks.filter(
    (task) => task.status !== "completed" && task.status !== "cancelled" && task.date === today,
  );

  const [completedNotes, setCompletedNotes] = useState(evening?.completedNotes ?? "");
  const [missedNotes, setMissedNotes] = useState(evening?.missedNotes ?? "");
  const [tomorrowFocus, setTomorrowFocus] = useState(evening?.tomorrowFocus ?? "");
  const [saved, setSaved] = useState(false);

  async function saveEvening() {
    await saveReview({
      dateKey: today,
      kind: "evening",
      topPriorities: priorities.map((p) => p.id),
      completedNotes,
      missedNotes,
      carryForwardIds: missed.map((m) => m.id),
      tomorrowFocus,
    });
    setSaved(true);
  }

  async function saveMorning() {
    await saveReview({
      dateKey: today,
      kind: "morning",
      topPriorities: priorities.map((p) => p.id),
      completedNotes: "",
      missedNotes: "",
      carryForwardIds: [],
      tomorrowFocus: priorities[0]?.title ?? "",
    });
  }

  async function moveMissedToTomorrow() {
    const tomorrow = addDays(today, 1);
    for (const task of missed) {
      await postponeTask(task.id, tomorrow);
    }
  }

  return (
    <div className="planner-page stack">
      <section className="planner-panel rise">
        <div className="planner-panel__head">
          <h2 className="planner-panel__title">{t("planner.review.morning")}</h2>
          {morning ? <span className="type-caption">{t("planner.review.saved")}</span> : null}
        </div>
        <p className="type-caption">{t("planner.review.morningHint")}</p>
        <ul className="planner-simple-list">
          {priorities.map((task) => (
            <li key={task.id}>
              <strong>{task.title}</strong>
              <span className="type-caption">{task.date ?? t("planner.unscheduled")}</span>
            </li>
          ))}
        </ul>
        <button type="button" className="ui-btn ui-btn--primary" onClick={() => void saveMorning()}>
          {t("planner.review.confirmMorning")}
        </button>
      </section>

      <section className="planner-panel rise">
        <h2 className="planner-panel__title">{t("planner.review.evening")}</h2>
        <p className="type-caption">{t("planner.review.eveningHint")}</p>
        <div className="planner-stats">
          <div>
            <span className="type-caption">{t("planner.review.completedCount")}</span>
            <strong>{completedToday.length}</strong>
          </div>
          <div>
            <span className="type-caption">{t("planner.review.missedCount")}</span>
            <strong>{missed.length}</strong>
          </div>
        </div>
        <Field label={t("planner.review.whatCompleted")}>
          <TextArea value={completedNotes} onChange={(e) => setCompletedNotes(e.target.value)} rows={2} />
        </Field>
        <Field label={t("planner.review.whatMissed")}>
          <TextArea value={missedNotes} onChange={(e) => setMissedNotes(e.target.value)} rows={2} />
        </Field>
        <Field label={t("planner.review.tomorrowFocus")}>
          <TextInput value={tomorrowFocus} onChange={(e) => setTomorrowFocus(e.target.value)} />
        </Field>
        <div className="planner-quick__actions">
          <button type="button" className="ui-btn ui-btn--ghost" onClick={() => void moveMissedToTomorrow()}>
            {t("planner.review.moveTomorrow")}
          </button>
          <button type="button" className="ui-btn ui-btn--primary" onClick={() => void saveEvening()}>
            {t("planner.review.saveEvening")}
          </button>
        </div>
        {saved ? <p className="type-caption">{t("planner.review.saved")}</p> : null}
      </section>

      <section className="planner-panel rise">
        <h2 className="planner-panel__title">{t("planner.review.weekly")}</h2>
        <div className="planner-stats planner-stats--wide">
          <div>
            <span className="type-caption">{t("planner.review.completionRate")}</span>
            <strong>{stats.completionRate}%</strong>
          </div>
          <div>
            <span className="type-caption">{t("planner.review.completedCount")}</span>
            <strong>{stats.completed}</strong>
          </div>
          <div>
            <span className="type-caption">{t("planner.dashboard.overdue", { count: stats.overdue })}</span>
            <strong>{stats.overdue}</strong>
          </div>
        </div>
        <div className="planner-heatmap" aria-label={t("planner.review.heatmap")}>
          {Array.from({ length: 7 }, (_, i) => {
            const key = addDays(weekFrom, i);
            const count = tasks.filter(
              (task) => task.status === "completed" && (task.completedAt?.slice(0, 10) === key || task.date === key),
            ).length;
            return (
              <div key={key} className="planner-heatmap__cell" data-level={Math.min(count, 4)} title={`${key}: ${count}`} />
            );
          })}
        </div>
      </section>
    </div>
  );
}
