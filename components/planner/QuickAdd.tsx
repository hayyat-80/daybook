"use client";

import { useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";

import { Field, Select, TextArea, TextInput } from "@/components/ui/Field";
import { Modal } from "@/components/ui/Modal";
import { DatePicker } from "@/components/ui/DatePicker";
import { TimePicker } from "@/components/ui/TimePicker";
import { parseNaturalLanguage } from "@/services/planner/parseNaturalLanguage";
import { taskFromParsed, usePlannerStore } from "@/stores/plannerStore";
import { useAppStore } from "@/stores/appStore";
import type { ParsedPlannerInput, PlannerPriority } from "@/types/planner";

type Mode = "natural" | "manual";

const PRIORITIES: PlannerPriority[] = ["low", "medium", "high", "urgent"];

export function QuickAddFab() {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [session, setSession] = useState(0);

  return (
    <>
      <button
        type="button"
        className="planner-fab"
        onClick={() => {
          setSession((n) => n + 1);
          setOpen(true);
        }}
        aria-label={t("planner.quickAdd")}
      >
        <span aria-hidden>+</span>
        <span className="planner-fab__label">{t("planner.quickAdd")}</span>
      </button>
      {open ? (
        <QuickAddModal key={session} open onClose={() => setOpen(false)} />
      ) : null}
    </>
  );
}

export function QuickAddModal({
  open,
  onClose,
  initialDate = "",
}: {
  open: boolean;
  onClose: () => void;
  initialDate?: string;
}) {
  const { t } = useTranslation();
  const categories = usePlannerStore((s) => s.categories);
  const addTask = usePlannerStore((s) => s.addTask);
  const timezone = useAppStore((s) => s.location.timezone) || "Europe/Berlin";

  const [mode, setMode] = useState<Mode>(initialDate ? "manual" : "natural");
  const [raw, setRaw] = useState("");
  const [parsed, setParsed] = useState<ParsedPlannerInput | null>(null);
  const [title, setTitle] = useState("");
  const [date, setDate] = useState(initialDate);
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [durationMinutes, setDurationMinutes] = useState("");
  const [categoryKey, setCategoryKey] = useState("personal");
  const [location, setLocation] = useState("");
  const [priority, setPriority] = useState<PlannerPriority>("medium");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function applyParsed(p: ParsedPlannerInput) {
    setParsed(p);
    setTitle(p.title);
    setDate(p.date ?? "");
    setStartTime(p.startTime ?? "");
    setEndTime(p.endTime ?? "");
    setDurationMinutes(p.durationMinutes != null ? String(p.durationMinutes) : "");
    setCategoryKey(p.categoryKey);
    setLocation(p.location ?? "");
    setPriority(p.priority);
    setNotes(p.notes ?? "");
  }

  function onParse(e: FormEvent) {
    e.preventDefault();
    if (!raw.trim()) {
      setError(t("planner.errors.empty"));
      return;
    }
    setError(null);
    applyParsed(parseNaturalLanguage(raw, { timezone }));
  }

  async function onSave(e: FormEvent) {
    e.preventDefault();
    if (!title.trim()) {
      setError(t("planner.errors.title"));
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const base = parsed
        ? taskFromParsed({
            ...parsed,
            title: title.trim(),
            date: date || null,
            startTime: startTime || null,
            endTime: endTime || null,
            durationMinutes: durationMinutes ? Number(durationMinutes) : null,
            categoryKey,
            location: location || null,
            priority,
            notes: notes || null,
          })
        : {
            title: title.trim(),
            description: "",
            categoryKey,
            date,
            startTime,
            endTime,
            durationMinutes,
            location,
            priority,
            status: "not_started" as const,
            notes,
            url: "",
            subtasks: [],
            reminders: [],
            recurrence: { kind: "none" as const },
          };
      await addTask(base);
      onClose();
    } catch {
      setError(t("planner.errors.save"));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal open={open} title={t("planner.quickAdd")} onClose={onClose}>
      <div className="planner-quick">
        <div className="segmented planner-quick__modes" role="tablist">
          <button
            type="button"
            className={`segmented__item${mode === "natural" ? " is-active" : ""}`}
            onClick={() => setMode("natural")}
          >
            {t("planner.modes.natural")}
          </button>
          <button
            type="button"
            className={`segmented__item${mode === "manual" ? " is-active" : ""}`}
            onClick={() => {
              setMode("manual");
              setParsed(null);
            }}
          >
            {t("planner.modes.manual")}
          </button>
        </div>

        {mode === "natural" && !parsed ? (
          <form className="stack" onSubmit={onParse}>
            <Field label={t("planner.fields.sayIt")}>
              <TextArea
                value={raw}
                onChange={(e) => setRaw(e.target.value)}
                rows={3}
                autoFocus
                placeholder={t("planner.placeholders.natural")}
              />
            </Field>
            <p className="type-caption planner-quick__hint">{t("planner.naturalHint")}</p>
            {error ? <p className="text-error">{error}</p> : null}
            <button type="submit" className="ui-btn ui-btn--primary ui-btn--block">
              {t("planner.parse")}
            </button>
          </form>
        ) : (
          <form className="stack" onSubmit={onSave}>
            {mode === "natural" && parsed ? (
              <p className="type-caption planner-quick__confirm">{t("planner.confirmParsed")}</p>
            ) : null}
            <Field label={t("planner.fields.title")}>
              <TextInput value={title} onChange={(e) => setTitle(e.target.value)} required autoFocus />
            </Field>
            <div className="form-grid-2 form-grid-2--wide">
              <Field label={t("planner.fields.date")}>
                <DatePicker value={date} onChange={setDate} allowClear />
              </Field>
              <Field label={t("planner.fields.category")}>
                <Select value={categoryKey} onChange={(e) => setCategoryKey(e.target.value)}>
                  {categories.map((c) => (
                    <option key={c.key} value={c.key}>
                      {c.name}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label={t("planner.fields.start")}>
                <TimePicker value={startTime} onChange={setStartTime} />
              </Field>
              <Field label={t("planner.fields.end")}>
                <TimePicker value={endTime} onChange={setEndTime} />
              </Field>
              <Field label={t("planner.fields.duration")}>
                <TextInput
                  type="number"
                  min={5}
                  step={5}
                  value={durationMinutes}
                  onChange={(e) => setDurationMinutes(e.target.value)}
                  placeholder="60"
                />
              </Field>
              <Field label={t("planner.fields.priority")}>
                <Select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as PlannerPriority)}
                >
                  {PRIORITIES.map((p) => (
                    <option key={p} value={p}>
                      {t(`planner.priority.${p}`)}
                    </option>
                  ))}
                </Select>
              </Field>
            </div>
            <Field label={t("planner.fields.location")}>
              <TextInput value={location} onChange={(e) => setLocation(e.target.value)} />
            </Field>
            <Field label={t("planner.fields.notes")}>
              <TextArea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} />
            </Field>
            {error ? <p className="text-error">{error}</p> : null}
            <div className="planner-quick__actions">
              {mode === "natural" && parsed ? (
                <button
                  type="button"
                  className="ui-btn ui-btn--ghost"
                  onClick={() => setParsed(null)}
                >
                  {t("planner.back")}
                </button>
              ) : null}
              <button
                type="submit"
                className={`ui-btn ui-btn--primary${saving ? " ui-btn--loading" : ""}`}
                disabled={saving}
              >
                {saving ? t("common.saving") : t("planner.save")}
              </button>
            </div>
          </form>
        )}
      </div>
    </Modal>
  );
}
