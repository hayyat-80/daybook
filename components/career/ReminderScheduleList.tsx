"use client";

import { useTranslation } from "react-i18next";

import { Field, TextInput } from "@/components/ui/Field";
import { TimePicker } from "@/components/ui/TimePicker";
import type { NotificationSchedule } from "@/types/career";

type Props = {
  items: NotificationSchedule[];
  emptyLabel: string;
  categoryLabel?: (item: NotificationSchedule) => string;
  onUpdate: (id: string, patch: Partial<NotificationSchedule>) => void;
  onDelete: (id: string) => void;
  onAdd: () => void;
  addLabel: string;
  title: string;
  hint?: string;
};

export function ReminderScheduleList({
  items,
  emptyLabel,
  categoryLabel,
  onUpdate,
  onDelete,
  onAdd,
  addLabel,
  title,
  hint,
}: Props) {
  const { t } = useTranslation();

  return (
    <section className="planner-panel rise stack">
      <div className="planner-panel__head">
        <h2 className="planner-panel__title">{title}</h2>
        <button type="button" className="ui-btn ui-btn--ghost ui-btn--sm" onClick={onAdd}>
          {addLabel}
        </button>
      </div>
      {hint ? <p className="type-caption">{hint}</p> : null}
      {items.length === 0 ? (
        <div className="empty-state">
          <p className="empty-state__title">{emptyLabel}</p>
          <button type="button" className="ui-btn ui-btn--primary ui-btn--block" onClick={onAdd}>
            {addLabel}
          </button>
        </div>
      ) : (
        items.map((s) => (
          <div key={s.id} className="career-schedule-row">
            <div className="career-schedule-row__top">
              <label className="planner-toggle">
                <input
                  type="checkbox"
                  checked={s.enabled}
                  onChange={(e) => onUpdate(s.id, { enabled: e.target.checked })}
                />
                {categoryLabel ? categoryLabel(s) : s.category}
              </label>
              <button
                type="button"
                className="ui-btn ui-btn--ghost ui-btn--sm"
                onClick={() => onDelete(s.id)}
              >
                {t("common.delete")}
              </button>
            </div>
            <div className="form-grid-2 form-grid-2--wide">
              <Field label={t("career.push.time")}>
                <TimePicker value={s.time} onChange={(time) => onUpdate(s.id, { time })} minuteStep={5} />
              </Field>
              <Field label={t("career.push.label")}>
                <TextInput value={s.label} onChange={(e) => onUpdate(s.id, { label: e.target.value })} />
              </Field>
            </div>
          </div>
        ))
      )}
    </section>
  );
}
