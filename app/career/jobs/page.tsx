"use client";

import Link from "next/link";
import { useMemo, useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";

import { Field, Select, TextArea, TextInput } from "@/components/ui/Field";
import { DatePicker } from "@/components/ui/DatePicker";
import { Modal } from "@/components/ui/Modal";
import { parseFlexibleDate } from "@/services/timetable/recurrence";
import { useCareerStore } from "@/stores/careerStore";
import { usePlannerStore } from "@/stores/plannerStore";
import {
  JOB_STATUSES,
  type JobApplicationDraft,
  type JobApplicationStatus,
} from "@/types/career";

function emptyDraft(): JobApplicationDraft {
  return {
    company: "",
    title: "",
    descriptionOrUrl: "",
    location: "Germany",
    jobType: "full-time",
    skills: [],
    requiredGermanLevel: "A2",
    applicationDate: null,
    status: "interested",
    contact: "",
    followUpDate: null,
    interviewDate: null,
    deadline: null,
    notes: "",
  };
}

export default function JobsPage() {
  const { t } = useTranslation();
  const applications = useCareerStore((s) => s.applications);
  const upsertApplication = useCareerStore((s) => s.upsertApplication);
  const removeApplication = useCareerStore((s) => s.removeApplication);
  const addTask = usePlannerStore((s) => s.addTask);

  const [status, setStatus] = useState<"all" | JobApplicationStatus>("all");
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [draft, setDraft] = useState(emptyDraft());
  const [skillsText, setSkillsText] = useState("");
  const [error, setError] = useState<string | null>(null);

  const filtered = useMemo(() => {
    return applications
      .filter((a) => (status === "all" ? true : a.status === status))
      .filter((a) => {
        const q = query.trim().toLowerCase();
        if (!q) return true;
        return a.company.toLowerCase().includes(q) || a.title.toLowerCase().includes(q);
      })
      .toSorted((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }, [applications, status, query]);

  const stats = useMemo(() => {
    const by: Record<string, number> = {};
    for (const a of applications) by[a.status] = (by[a.status] ?? 0) + 1;
    return by;
  }, [applications]);

  function openCreate() {
    setEditId(null);
    setDraft(emptyDraft());
    setSkillsText("");
    setError(null);
    setOpen(true);
  }

  function openEdit(id: string) {
    const a = applications.find((x) => x.id === id);
    if (!a) return;
    setEditId(id);
    setDraft({ ...a });
    setSkillsText(a.skills.join(", "));
    setError(null);
    setOpen(true);
  }

  async function onSave(e: FormEvent) {
    e.preventDefault();
    if (!draft.company.trim() || !draft.title.trim()) {
      setError(t("career.jobs.errors.required"));
      return;
    }
    const payload: JobApplicationDraft = {
      ...draft,
      company: draft.company.trim(),
      title: draft.title.trim(),
      skills: skillsText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      applicationDate: draft.applicationDate ? parseFlexibleDate(draft.applicationDate) : null,
      followUpDate: draft.followUpDate ? parseFlexibleDate(draft.followUpDate) : null,
      interviewDate: draft.interviewDate ? parseFlexibleDate(draft.interviewDate) : null,
      deadline: draft.deadline ? parseFlexibleDate(draft.deadline) : null,
    };
    const result = await upsertApplication(payload, editId ?? undefined);
    if (!result.ok) {
      setError(t("career.jobs.errors.duplicate", { company: result.duplicate.company }));
      return;
    }
    if (payload.followUpDate) {
      await addTask({
        title: `Follow up: ${payload.company} — ${payload.title}`,
        categoryKey: "job_applications",
        date: payload.followUpDate,
        priority: "high",
        status: "not_started",
        description: "",
        startTime: "",
        endTime: "",
        durationMinutes: "",
        location: payload.location,
        notes: payload.notes,
        url: payload.descriptionOrUrl,
        subtasks: [],
        reminders: [],
        recurrence: { kind: "none" },
      });
    }
    if (payload.interviewDate) {
      await addTask({
        title: `Interview: ${payload.company} — ${payload.title}`,
        categoryKey: "job_applications",
        date: payload.interviewDate,
        priority: "urgent",
        status: "not_started",
        description: "",
        startTime: "10:00",
        endTime: "",
        durationMinutes: "60",
        location: payload.location,
        notes: payload.notes,
        url: payload.descriptionOrUrl,
        subtasks: [],
        reminders: [{ id: `rem_${Date.now()}`, minutesBefore: 60, label: "1h before" }],
        recurrence: { kind: "none" },
      });
    }
    setOpen(false);
  }

  return (
    <div className="planner-page stack">
      <div className="planner-filters rise">
        <Field label={t("career.jobs.search")}>
          <TextInput value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Company / title" />
        </Field>
        <Field label={t("career.jobs.status")}>
          <Select value={status} onChange={(e) => setStatus(e.target.value as typeof status)}>
            <option value="all">{t("career.jobs.allStatuses")}</option>
            {JOB_STATUSES.map((s) => (
              <option key={s} value={s}>
                {t(`career.jobs.statuses.${s}`)}
              </option>
            ))}
          </Select>
        </Field>
      </div>

      <section className="planner-panel rise">
        <div className="planner-panel__head">
          <h2 className="planner-panel__title">{t("career.jobs.stats")}</h2>
        </div>
        <div className="planner-stats planner-stats--wide">
          <div>
            <span className="type-caption">{t("career.jobs.total")}</span>
            <strong>{applications.length}</strong>
          </div>
          <div>
            <span className="type-caption">{t("career.jobs.statuses.applied")}</span>
            <strong>{stats.applied ?? 0}</strong>
          </div>
          <div>
            <span className="type-caption">{t("career.jobs.statuses.interview_scheduled")}</span>
            <strong>{(stats.interview_scheduled ?? 0) + (stats.technical_interview ?? 0)}</strong>
          </div>
        </div>
      </section>

      {filtered.length === 0 ? (
        <section className="planner-panel rise">
          <div className="empty-state">
            <p className="empty-state__title">{t("career.jobs.empty")}</p>
            <p className="empty-state__body">{t("career.jobs.emptyBody")}</p>
            <button type="button" className="ui-btn ui-btn--primary ui-btn--block" onClick={openCreate}>
              {t("career.jobs.add")}
            </button>
          </div>
        </section>
      ) : (
        <>
          <ul className="planner-task-list rise">
            {filtered.map((a) => (
              <li key={a.id} className="planner-task-row">
                <div className="planner-task-row__body">
                  <strong>
                    {a.company} — {a.title}
                  </strong>
                  <div className="planner-task-row__meta">
                    <span className="type-caption">{t(`career.jobs.statuses.${a.status}`)}</span>
                    <span className="type-caption">{a.location}</span>
                    {a.followUpDate ? <span className="type-caption">FU {a.followUpDate}</span> : null}
                    {a.interviewDate ? <span className="type-caption">IV {a.interviewDate}</span> : null}
                  </div>
                </div>
                <div className="planner-task-row__actions">
                  <Link href={`/career/jobs/${a.id}`} className="ui-btn ui-btn--ghost ui-btn--sm">
                    {t("career.jobs.open")}
                  </Link>
                  <button type="button" className="ui-btn ui-btn--ghost ui-btn--sm" onClick={() => openEdit(a.id)}>
                    {t("career.jobs.edit")}
                  </button>
                  <button
                    type="button"
                    className="ui-btn ui-btn--ghost ui-btn--sm"
                    onClick={() => void removeApplication(a.id)}
                  >
                    {t("career.jobs.delete")}
                  </button>
                </div>
              </li>
            ))}
          </ul>
          <button type="button" className="ui-btn ui-btn--primary ui-btn--block" onClick={openCreate}>
            {t("career.jobs.add")}
          </button>
        </>
      )}

      <Modal open={open} title={editId ? t("career.jobs.edit") : t("career.jobs.add")} onClose={() => setOpen(false)} wide>
        <form className="stack" onSubmit={onSave}>
          <div className="form-grid-2 form-grid-2--wide">
            <Field label={t("career.jobs.fields.company")}>
              <TextInput value={draft.company} onChange={(e) => setDraft({ ...draft, company: e.target.value })} required />
            </Field>
            <Field label={t("career.jobs.fields.title")}>
              <TextInput value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} required />
            </Field>
            <Field label={t("career.jobs.fields.status")}>
              <Select
                value={draft.status}
                onChange={(e) => setDraft({ ...draft, status: e.target.value as JobApplicationStatus })}
              >
                {JOB_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {t(`career.jobs.statuses.${s}`)}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label={t("career.jobs.fields.location")}>
              <TextInput value={draft.location} onChange={(e) => setDraft({ ...draft, location: e.target.value })} />
            </Field>
            <Field label={t("career.jobs.fields.jobType")}>
              <TextInput value={draft.jobType} onChange={(e) => setDraft({ ...draft, jobType: e.target.value })} />
            </Field>
            <Field label={t("career.jobs.fields.german")}>
              <TextInput
                value={draft.requiredGermanLevel}
                onChange={(e) => setDraft({ ...draft, requiredGermanLevel: e.target.value })}
              />
            </Field>
            <Field label={t("career.jobs.fields.applicationDate")}>
              <DatePicker
                value={draft.applicationDate ?? ""}
                onChange={(v) => setDraft({ ...draft, applicationDate: v })}
                allowClear
              />
            </Field>
            <Field label={t("career.jobs.fields.deadline")}>
              <DatePicker value={draft.deadline ?? ""} onChange={(v) => setDraft({ ...draft, deadline: v })} allowClear />
            </Field>
            <Field label={t("career.jobs.fields.followUp")}>
              <DatePicker
                value={draft.followUpDate ?? ""}
                onChange={(v) => setDraft({ ...draft, followUpDate: v })}
                allowClear
              />
            </Field>
            <Field label={t("career.jobs.fields.interview")}>
              <DatePicker
                value={draft.interviewDate ?? ""}
                onChange={(v) => setDraft({ ...draft, interviewDate: v })}
                allowClear
              />
            </Field>
          </div>
          <Field label={t("career.jobs.fields.skills")}>
            <TextInput value={skillsText} onChange={(e) => setSkillsText(e.target.value)} placeholder="React, TypeScript" />
          </Field>
          <Field label={t("career.jobs.fields.url")}>
            <TextInput
              value={draft.descriptionOrUrl}
              onChange={(e) => setDraft({ ...draft, descriptionOrUrl: e.target.value })}
            />
          </Field>
          <Field label={t("career.jobs.fields.contact")}>
            <TextInput value={draft.contact} onChange={(e) => setDraft({ ...draft, contact: e.target.value })} />
          </Field>
          <Field label={t("career.jobs.fields.notes")}>
            <TextArea value={draft.notes} onChange={(e) => setDraft({ ...draft, notes: e.target.value })} rows={3} />
          </Field>
          {error ? <p className="text-error">{error}</p> : null}
          <button type="submit" className="ui-btn ui-btn--primary">
            {t("planner.save")}
          </button>
        </form>
      </Modal>
    </div>
  );
}
