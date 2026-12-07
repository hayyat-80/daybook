"use client";

import { useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";

import { Field, TextInput } from "@/components/ui/Field";
import { useCareerStore } from "@/stores/careerStore";

export default function CareerSchedulePage() {
  const { t } = useTranslation();
  const profile = useCareerStore((s) => s.profile);
  const updateProfile = useCareerStore((s) => s.updateProfile);
  const [targets, setTargets] = useState(profile.weeklyTargets);
  const [hours, setHours] = useState(String(profile.availableHoursDaily));
  const [saved, setSaved] = useState(false);

  async function onSave(e: FormEvent) {
    e.preventDefault();
    await updateProfile({
      weeklyTargets: {
        ...profile.weeklyTargets,
        jobApplicationsPerWeek: Number(targets.jobApplicationsPerWeek) || 5,
        interviewPrepSessions: Number(targets.interviewPrepSessions) || 3,
        networkingConversations: Number(targets.networkingConversations) || 2,
        weeklyReviews: Number(targets.weeklyReviews) || 1,
      },
      availableHoursDaily: Number(hours) || 5,
    });
    setSaved(true);
  }

  return (
    <div className="planner-page stack">
      <section className="planner-panel rise">
        <h2 className="planner-panel__title">{t("career.schedule.title")}</h2>
        <p className="type-caption">{t("career.schedule.hint")}</p>
        <form className="stack" onSubmit={onSave}>
          <Field label={t("career.schedule.jobApps")}>
            <TextInput
              type="number"
              min={1}
              value={targets.jobApplicationsPerWeek}
              onChange={(e) => setTargets({ ...targets, jobApplicationsPerWeek: Number(e.target.value) })}
            />
          </Field>
          <Field label={t("career.schedule.interviewPrep")}>
            <TextInput
              type="number"
              min={0}
              value={targets.interviewPrepSessions}
              onChange={(e) => setTargets({ ...targets, interviewPrepSessions: Number(e.target.value) })}
            />
          </Field>
          <Field label={t("career.schedule.networking")}>
            <TextInput
              type="number"
              min={0}
              value={targets.networkingConversations}
              onChange={(e) => setTargets({ ...targets, networkingConversations: Number(e.target.value) })}
            />
          </Field>
          <Field label={t("career.schedule.hours")}>
            <TextInput type="number" min={1} value={hours} onChange={(e) => setHours(e.target.value)} />
          </Field>
          <button type="submit" className="ui-btn ui-btn--primary">
            {t("planner.save")}
          </button>
          {saved ? <p className="type-caption">{t("career.schedule.saved")}</p> : null}
        </form>
      </section>
    </div>
  );
}
