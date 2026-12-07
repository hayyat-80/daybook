"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useMemo, useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";

import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { DatePicker } from "@/components/ui/DatePicker";
import { Field, Select, TextArea, TextInput } from "@/components/ui/Field";
import { parseFlexibleDate } from "@/services/timetable/recurrence";
import { useCareerStore } from "@/stores/careerStore";
import {
  JOB_STATUSES,
  type JobApplicationDraft,
  type JobApplicationStatus,
} from "@/types/career";

export default function JobDetailPage() {
  const { t } = useTranslation();
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const applications = useCareerStore((s) => s.applications);
  const upsertApplication = useCareerStore((s) => s.upsertApplication);
  const removeApplication = useCareerStore((s) => s.removeApplication);
  const app = applications.find((a) => a.id === params.id);

  const [editing, setEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [draft, setDraft] = useState<JobApplicationDraft | null>(null);
  const [skillsText, setSkillsText] = useState("");

  const initial = useMemo(() => app ?? null, [app]);

  if (!initial) {
    return (
      <div className="planner-panel rise stack">
        <p className="planner-empty">{t("career.jobs.notFound")}</p>
        <Link href="/career/jobs" className="ui-btn ui-btn--primary ui-btn--block">
          {t("career.jobs.back")}
        </Link>
      </div>
    );
  }

  function startEdit() {
    setDraft({ ...initial! });
    setSkillsText(initial!.skills.join(", "));
    setError(null);
    setEditing(true);
  }

  async function onSave(e: FormEvent) {
    e.preventDefault();
    if (!draft || !initial) return;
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
    const result = await upsertApplication(payload, initial.id);
    if (!result.ok) {
      setError(t("career.jobs.errors.duplicate", { company: result.duplicate.company }));
      return;
    }
    setEditing(false);
  }

  if (editing && draft) {
    return (
      <div className="planner-page stack">
        <section className="planner-panel rise">
          <form className="stack" onSubmit={onSave}>
            <div className="form-section">
              <h3 className="form-section__title">{t("career.jobs.sections.basics")}</h3>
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
              </div>
            </div>
            <div className="form-section">
              <h3 className="form-section__title">{t("career.jobs.sections.dates")}</h3>
              <div className="form-grid-2 form-grid-2--wide">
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
                <Field label={t("career.jobs.fields.deadline")}>
                  <DatePicker value={draft.deadline ?? ""} onChange={(v) => setDraft({ ...draft, deadline: v })} allowClear />
                </Field>
                <Field label={t("career.jobs.fields.applicationDate")}>
                  <DatePicker
                    value={draft.applicationDate ?? ""}
                    onChange={(v) => setDraft({ ...draft, applicationDate: v })}
                    allowClear
                  />
                </Field>
              </div>
            </div>
            <div className="form-section">
              <h3 className="form-section__title">{t("career.jobs.sections.notes")}</h3>
              <Field label={t("career.jobs.fields.skills")}>
                <TextInput value={skillsText} onChange={(e) => setSkillsText(e.target.value)} />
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
            </div>
            {error ? <p className="text-error">{error}</p> : null}
            <button type="submit" className="ui-btn ui-btn--primary ui-btn--block">
              {t("common.save")}
            </button>
            <button type="button" className="ui-btn ui-btn--ghost ui-btn--block" onClick={() => setEditing(false)}>
              {t("common.cancel")}
            </button>
          </form>
        </section>
      </div>
    );
  }

  return (
    <div className="planner-page stack">
      <section className="planner-panel rise stack">
        <Link href="/career/jobs" className="type-caption">
          ← {t("career.jobs.back")}
        </Link>
        <h2 className="planner-panel__title">
          {initial.company} — {initial.title}
        </h2>
        <p>{t(`career.jobs.statuses.${initial.status}`)}</p>
        <p className="type-caption">
          {initial.location} · {initial.jobType}
        </p>
        <p className="type-caption">
          {t("career.jobs.fields.german")}: {initial.requiredGermanLevel || "—"}
        </p>
        <p className="type-caption">Skills: {initial.skills.join(", ") || "—"}</p>
        <p className="type-caption">
          {t("career.jobs.fields.followUp")}: {initial.followUpDate ?? "—"}
        </p>
        <p className="type-caption">
          {t("career.jobs.fields.interview")}: {initial.interviewDate ?? "—"}
        </p>
        <p className="type-caption">
          {t("career.jobs.fields.deadline")}: {initial.deadline ?? "—"}
        </p>
        {initial.descriptionOrUrl ? (
          <p>
            <a href={initial.descriptionOrUrl} target="_blank" rel="noreferrer">
              {initial.descriptionOrUrl}
            </a>
          </p>
        ) : null}
        {initial.notes ? <p>{initial.notes}</p> : null}
        {initial.contact ? <p className="type-caption">{initial.contact}</p> : null}
        <button type="button" className="ui-btn ui-btn--primary ui-btn--block" onClick={startEdit}>
          {t("common.edit")}
        </button>
        <button type="button" className="ui-btn ui-btn--ghost ui-btn--block" onClick={() => setConfirmDelete(true)}>
          {t("common.delete")}
        </button>
      </section>

      <ConfirmModal
        open={confirmDelete}
        title={t("career.jobs.delete")}
        body={t("career.jobs.deleteBody", { company: initial.company, title: initial.title })}
        confirmLabel={t("common.delete")}
        cancelLabel={t("common.cancel")}
        onCancel={() => setConfirmDelete(false)}
        onConfirm={() => {
          void removeApplication(initial.id).then(() => router.replace("/career/jobs"));
        }}
      />
    </div>
  );
}
