"use client";

import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";

import { CategoryChip } from "@/components/planner/CategoryChip";
import { Field, Select } from "@/components/ui/Field";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { usePlannerStore } from "@/stores/plannerStore";
import type { PlannerPriority, PlannerStatus, PlannerTask } from "@/types/planner";

type Filter = "all" | "open" | "done" | PlannerStatus;

export default function PlannerTasksPage() {
  const { t } = useTranslation();
  const tasks = usePlannerStore((s) => s.tasks);
  const categories = usePlannerStore((s) => s.categories);
  const setStatus = usePlannerStore((s) => s.setStatus);
  const removeTask = usePlannerStore((s) => s.removeTask);
  const updateTask = usePlannerStore((s) => s.updateTask);

  const [filter, setFilter] = useState<Filter>("open");
  const [category, setCategory] = useState("all");
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [editId, setEditId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    return tasks
      .filter((task) => {
        if (category !== "all" && task.categoryKey !== category) return false;
        if (filter === "all") return true;
        if (filter === "open") return task.status !== "completed" && task.status !== "cancelled";
        if (filter === "done") return task.status === "completed";
        return task.status === filter;
      })
      .toSorted((a, b) => (a.date ?? "9999").localeCompare(b.date ?? "9999") || a.title.localeCompare(b.title));
  }, [tasks, filter, category]);

  const editing = tasks.find((t) => t.id === editId) ?? null;

  return (
    <div className="planner-page stack">
      <div className="planner-filters rise">
        <Field label={t("planner.fields.status")}>
          <Select value={filter} onChange={(e) => setFilter(e.target.value as Filter)}>
            <option value="open">{t("planner.filters.open")}</option>
            <option value="all">{t("planner.filters.all")}</option>
            <option value="done">{t("planner.filters.done")}</option>
            <option value="in_progress">{t("planner.status.in_progress")}</option>
            <option value="cancelled">{t("planner.status.cancelled")}</option>
          </Select>
        </Field>
        <Field label={t("planner.fields.category")}>
          <Select value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="all">{t("planner.filters.allCategories")}</option>
            {categories.map((c) => (
              <option key={c.key} value={c.key}>
                {c.name}
              </option>
            ))}
          </Select>
        </Field>
      </div>

      {filtered.length === 0 ? (
        <p className="planner-empty">{t("planner.emptyTasks")}</p>
      ) : (
        <ul className="planner-task-list rise">
          {filtered.map((task) => (
            <TaskRow
              key={task.id}
              task={task}
              category={categories.find((c) => c.key === task.categoryKey)}
              onToggle={() =>
                void setStatus(task.id, task.status === "completed" ? "not_started" : "completed")
              }
              onEdit={() => setEditId(task.id)}
              onDelete={() => setDeleteId(task.id)}
              t={t}
            />
          ))}
        </ul>
      )}

      <ConfirmModal
        open={Boolean(deleteId)}
        title={t("planner.deleteTitle")}
        body={t("planner.deleteBody")}
        confirmLabel={t("planner.delete")}
        cancelLabel={t("common.cancel")}
        onCancel={() => setDeleteId(null)}
        onConfirm={() => {
          if (deleteId) void removeTask(deleteId);
          setDeleteId(null);
        }}
      />

      {editing ? (
        <EditPrioritySheet
          task={editing}
          onClose={() => setEditId(null)}
          onSave={(priority, status) => {
            void updateTask(editing.id, { priority, status });
            setEditId(null);
          }}
        />
      ) : null}
    </div>
  );
}

function TaskRow({
  task,
  category,
  onToggle,
  onEdit,
  onDelete,
  t,
}: {
  task: PlannerTask;
  category: ReturnType<typeof usePlannerStore.getState>["categories"][number] | undefined;
  onToggle: () => void;
  onEdit: () => void;
  onDelete: () => void;
  t: (k: string, o?: Record<string, unknown>) => string;
}) {
  return (
    <li className={`planner-task-row${task.status === "completed" ? " is-done" : ""}`}>
      <button
        type="button"
        className={`planner-check${task.status === "completed" ? " is-checked" : ""}`}
        onClick={onToggle}
        aria-label={t("planner.markDone")}
      />
      <div className="planner-task-row__body">
        <strong>{task.title}</strong>
        <div className="planner-task-row__meta">
          <CategoryChip category={category} compact />
          <span className="type-caption">{task.date ?? t("planner.unscheduled")}</span>
          <span className="type-caption">{t(`planner.priority.${task.priority}`)}</span>
        </div>
      </div>
      <div className="planner-task-row__actions">
        <button type="button" className="ui-btn ui-btn--ghost ui-btn--sm" onClick={onEdit}>
          {t("planner.edit")}
        </button>
        <button type="button" className="ui-btn ui-btn--ghost ui-btn--sm" onClick={onDelete}>
          {t("planner.delete")}
        </button>
      </div>
    </li>
  );
}

function EditPrioritySheet({
  task,
  onClose,
  onSave,
}: {
  task: PlannerTask;
  onClose: () => void;
  onSave: (priority: PlannerPriority, status: PlannerStatus) => void;
}) {
  const { t } = useTranslation();
  const [priority, setPriority] = useState(task.priority);
  const [status, setStatus] = useState(task.status);
  return (
    <div className="planner-sheet">
      <div className="planner-sheet__panel rise">
        <h3>{task.title}</h3>
        <Field label={t("planner.fields.priority")}>
          <Select value={priority} onChange={(e) => setPriority(e.target.value as PlannerPriority)}>
            {(["low", "medium", "high", "urgent"] as PlannerPriority[]).map((p) => (
              <option key={p} value={p}>
                {t(`planner.priority.${p}`)}
              </option>
            ))}
          </Select>
        </Field>
        <Field label={t("planner.fields.status")}>
          <Select value={status} onChange={(e) => setStatus(e.target.value as PlannerStatus)}>
            {(["not_started", "in_progress", "completed", "cancelled"] as PlannerStatus[]).map((s) => (
              <option key={s} value={s}>
                {t(`planner.status.${s}`)}
              </option>
            ))}
          </Select>
        </Field>
        <div className="planner-quick__actions">
          <button type="button" className="ui-btn ui-btn--ghost" onClick={onClose}>
            {t("common.cancel")}
          </button>
          <button type="button" className="ui-btn ui-btn--primary" onClick={() => onSave(priority, status)}>
            {t("planner.save")}
          </button>
        </div>
      </div>
    </div>
  );
}
