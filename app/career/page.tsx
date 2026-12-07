"use client";

import Link from "next/link";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";

import { useTickingNow } from "@/hooks/usePrayerDay";
import { dateKeyFromDate } from "@/services/tracking/prayerLog";
import { useCareerStore } from "@/stores/careerStore";

export default function CareerDashboardPage() {
  const { t } = useTranslation();
  const today = dateKeyFromDate(useTickingNow(60_000));
  const profile = useCareerStore((s) => s.profile);
  const applications = useCareerStore((s) => s.applications);
  const schedules = useCareerStore((s) => s.schedules);

  const weekStart = useMemo(() => {
    const d = new Date(`${today}T12:00:00`);
    const day = (d.getDay() + 6) % 7;
    d.setDate(d.getDate() - day);
    return dateKeyFromDate(d);
  }, [today]);

  const weekApps = applications.filter(
    (a) => a.applicationDate && a.applicationDate >= weekStart && a.applicationDate <= today,
  );
  const appliedCount = applications.filter((a) =>
    ["applied", "follow_up", "interview_scheduled", "technical_interview", "offer"].includes(a.status),
  ).length;
  const upcoming = applications
    .filter((a) => (a.interviewDate && a.interviewDate >= today) || (a.followUpDate && a.followUpDate >= today))
    .toSorted((a, b) => (a.interviewDate ?? a.followUpDate ?? "").localeCompare(b.interviewDate ?? b.followUpDate ?? ""))
    .slice(0, 5);

  return (
    <div className="planner-page stack">
      <section className="planner-stats planner-stats--wide rise planner-panel">
        <div>
          <span className="type-caption">{t("career.dashboard.submitted")}</span>
          <strong>{appliedCount}</strong>
        </div>
        <div>
          <span className="type-caption">{t("career.dashboard.weekApps")}</span>
          <strong>
            {weekApps.length}/{profile.weeklyTargets.jobApplicationsPerWeek}
          </strong>
        </div>
        <div>
          <span className="type-caption">{t("career.dashboard.totalApps")}</span>
          <strong>{applications.length}</strong>
        </div>
      </section>

      <section className="planner-panel rise">
        <div className="planner-panel__head">
          <h2 className="planner-panel__title">{t("career.dashboard.jobsToday")}</h2>
          <Link href="/career/jobs" className="planner-panel__link">
            {t("career.dashboard.openJobs")}
          </Link>
        </div>
        <h3 className="planner-panel__title" style={{ fontSize: "0.95rem" }}>
          {t("career.dashboard.upcoming")}
        </h3>
        {upcoming.length === 0 ? (
          <p className="planner-empty">{t("career.dashboard.noUpcoming")}</p>
        ) : (
          <ul className="planner-simple-list">
            {upcoming.map((a) => (
              <li key={a.id}>
                <span>
                  {a.company} — {a.title}
                </span>
                <span className="type-caption">{a.interviewDate ?? a.followUpDate}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="planner-panel rise">
        <h2 className="planner-panel__title">{t("career.dashboard.reminders")}</h2>
        <ul className="planner-simple-list">
          {schedules
            .filter((s) => s.enabled && s.category !== "german")
            .map((s) => (
              <li key={s.id}>
                <span>{s.label || s.category}</span>
                <span className="type-caption">
                  {s.time} · {s.timezone}
                </span>
              </li>
            ))}
        </ul>
        <Link href="/career/notifications" className="ui-btn ui-btn--ghost">
          {t("career.nav.notifications")}
        </Link>
      </section>
    </div>
  );
}
