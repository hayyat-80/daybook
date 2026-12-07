"use client";

import { useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";

import { ReminderScheduleList } from "@/components/career/ReminderScheduleList";
import { Field, TextInput } from "@/components/ui/Field";
import { createId } from "@/services/timetable/recurrence";
import { useCareerStore } from "@/stores/careerStore";
import type { NotificationSchedule } from "@/types/career";

export default function GermanGoalsPage() {
  const { t } = useTranslation();
  const profile = useCareerStore((s) => s.profile);
  const updateProfile = useCareerStore((s) => s.updateProfile);
  const schedules = useCareerStore((s) => s.schedules);
  const setSchedules = useCareerStore((s) => s.setSchedules);
  const [days, setDays] = useState(String(profile.weeklyTargets.germanDaysPerWeek));
  const [level, setLevel] = useState(profile.germanLevel);
  const [target, setTarget] = useState(profile.germanTarget);
  const [saved, setSaved] = useState(false);

  const germanSchedules = schedules.filter((s) => s.category === "german");

  async function onSave(e: FormEvent) {
    e.preventDefault();
    await updateProfile({
      weeklyTargets: {
        ...profile.weeklyTargets,
        germanDaysPerWeek: Number(days) || 5,
      },
      germanLevel: level as typeof profile.germanLevel,
      germanTarget: target as typeof profile.germanTarget,
    });
    setSaved(true);
  }

  function updateSchedule(id: string, patch: Partial<NotificationSchedule>) {
    void setSchedules(schedules.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  }

  function deleteSchedule(id: string) {
    void setSchedules(schedules.filter((s) => s.id !== id));
  }

  function addSchedule() {
    const next: NotificationSchedule = {
      id: createId("sch"),
      category: "german",
      time: "09:00",
      daysOfWeek: [1, 2, 3, 4, 5, 6],
      enabled: true,
      timezone: profile.timezone || "Europe/Berlin",
      label: "German lesson",
    };
    void setSchedules([...schedules, next]);
  }

  return (
    <div className="planner-page stack">
      <section className="planner-panel rise">
        <h2 className="planner-panel__title">{t("german.goals.title")}</h2>
        <p className="type-caption">{t("german.goals.hint")}</p>
        <form className="stack" onSubmit={onSave}>
          <Field label={t("german.goals.daysPerWeek")}>
            <TextInput type="number" min={1} max={7} value={days} onChange={(e) => setDays(e.target.value)} />
          </Field>
          <Field label={t("german.goals.level")}>
            <TextInput value={level} onChange={(e) => setLevel(e.target.value as typeof level)} />
          </Field>
          <Field label={t("german.goals.target")}>
            <TextInput value={target} onChange={(e) => setTarget(e.target.value as typeof target)} />
          </Field>
          <button type="submit" className="ui-btn ui-btn--primary ui-btn--block">
            {t("planner.save")}
          </button>
          {saved ? <p className="type-caption">{t("german.goals.saved")}</p> : null}
        </form>
      </section>

      <ReminderScheduleList
        title={t("german.goals.reminders")}
        hint={t("german.goals.remindersHint")}
        addLabel={t("german.goals.addReminder")}
        emptyLabel={t("german.goals.noReminders")}
        items={germanSchedules}
        categoryLabel={() => t("german.goals.lessonReminder")}
        onAdd={addSchedule}
        onUpdate={updateSchedule}
        onDelete={deleteSchedule}
      />
    </div>
  );
}
