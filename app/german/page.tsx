"use client";

import Link from "next/link";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";

import { useTickingNow } from "@/hooks/usePrayerDay";
import { dateKeyFromDate } from "@/services/tracking/prayerLog";
import { useCareerStore } from "@/stores/careerStore";

export default function GermanHomePage() {
  const { t } = useTranslation();
  const today = dateKeyFromDate(useTickingNow(60_000));
  const profile = useCareerStore((s) => s.profile);
  const sessions = useCareerStore((s) => s.sessions);
  const vocabProgress = useCareerStore((s) => s.vocabProgress);
  const grammarProgress = useCareerStore((s) => s.grammarProgress);
  const todaySession = sessions.find((s) => s.dateKey === today);

  const streak = useMemo(() => {
    let n = 0;
    for (let i = 0; i < 60; i++) {
      const d = new Date(`${today}T12:00:00`);
      d.setDate(d.getDate() - i);
      const key = dateKeyFromDate(d);
      if (!sessions.some((s) => s.dateKey === key && s.completed)) break;
      n += 1;
    }
    return n;
  }, [sessions, today]);

  const weekStart = useMemo(() => {
    const d = new Date(`${today}T12:00:00`);
    const day = (d.getDay() + 6) % 7;
    d.setDate(d.getDate() - day);
    return dateKeyFromDate(d);
  }, [today]);

  const weekSessions = sessions.filter((s) => s.dateKey >= weekStart && s.dateKey <= today && s.completed);
  const activeGrammar = grammarProgress.find((g) => g.status === "in_progress" || g.status === "available");
  const difficult = vocabProgress.filter((v) => v.difficult).length;

  return (
    <div className="planner-page stack">
      {!profile.placementCompleted ? (
        <section className="planner-panel planner-panel--warn rise">
          <h2 className="planner-panel__title">{t("german.placementNeeded")}</h2>
          <p className="type-caption">{t("german.placementHint")}</p>
          <Link href="/german/assess" className="ui-btn ui-btn--primary ui-btn--block">
            {t("german.startPlacement")}
          </Link>
        </section>
      ) : null}

      <section className="planner-stats planner-stats--wide rise planner-panel">
        <div>
          <span className="type-caption">{t("german.streakLabel")}</span>
          <strong>{streak}</strong>
        </div>
        <div>
          <span className="type-caption">{t("german.weekLabel")}</span>
          <strong>
            {weekSessions.length}/{profile.weeklyTargets.germanDaysPerWeek}
          </strong>
        </div>
        <div>
          <span className="type-caption">{t("german.wordsLabel")}</span>
          <strong>{vocabProgress.filter((v) => v.introducedOn).length}</strong>
        </div>
      </section>

      <section className="planner-panel rise">
        <h2 className="planner-panel__title">{t("german.homeTitle")}</h2>
        <p className="type-caption">
          {t("german.levelLine", { level: profile.germanLevel, target: profile.germanTarget })}
        </p>
        <p className="type-caption">{t("german.streak", { count: streak })}</p>
        {!profile.placementCompleted ? (
          <Link href="/german/assess" className="ui-btn ui-btn--primary ui-btn--block">
            {t("german.startPlacement")}
          </Link>
        ) : (
          <Link href="/german/lesson" className="ui-btn ui-btn--primary ui-btn--block">
            {todaySession?.completed ? t("german.openLessonAgain") : t("german.startLesson")}
          </Link>
        )}
      </section>

      <section className="planner-panel rise">
        <h2 className="planner-panel__title">{t("german.weakAreas")}</h2>
        {profile.weakAreas.length === 0 ? (
          <p className="planner-empty">{t("german.noWeak")}</p>
        ) : (
          <ul className="planner-simple-list">
            {profile.weakAreas.map((w) => (
              <li key={w}>
                <span>{w}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="planner-panel rise">
        <h2 className="planner-panel__title">{t("german.progress")}</h2>
        <p className="type-caption">
          {t("german.wordsLearned", { count: vocabProgress.filter((v) => v.introducedOn).length })}
        </p>
        <p className="type-caption">{t("german.difficultWords", { count: difficult })}</p>
        <p className="type-caption">
          {t("german.grammarFocus", { topic: activeGrammar?.topicId ?? "—" })}
        </p>
        <Link href="/german/practice" className="ui-btn ui-btn--ghost ui-btn--block">
          {t("german.extraPractice")}
        </Link>
      </section>
    </div>
  );
}
