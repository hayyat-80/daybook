"use client";

import { useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";

import { CategoryChip } from "@/components/planner/CategoryChip";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { Field, TextInput } from "@/components/ui/Field";
import { usePlannerStore } from "@/stores/plannerStore";

export default function PlannerSettingsPage() {
  const { t } = useTranslation();
  const categories = usePlannerStore((s) => s.categories);
  const addCategory = usePlannerStore((s) => s.addCategory);
  const removeCategory = usePlannerStore((s) => s.removeCategory);
  const [name, setName] = useState("");
  const [color, setColor] = useState("#1F7A66");
  const [notifyEnabled, setNotifyEnabled] = useState(true);
  const [defaultMinutes, setDefaultMinutes] = useState("15");
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [permission, setPermission] = useState<NotificationPermission | "unsupported">(() => {
    if (typeof window === "undefined" || typeof Notification === "undefined") return "unsupported";
    return Notification.permission;
  });

  const pendingDelete = categories.find((c) => c.id === deleteId) ?? null;

  async function onAdd(e: FormEvent) {
    e.preventDefault();
    await addCategory(name, color);
    setName("");
  }

  async function enableNotifications() {
    if (typeof Notification === "undefined") {
      setPermission("unsupported");
      return;
    }
    const result = await Notification.requestPermission();
    setPermission(result);
  }

  return (
    <div className="planner-page stack">
      <section className="planner-panel rise">
        <h2 className="planner-panel__title">{t("planner.settings.categories")}</h2>
        <ul className="planner-cat-list">
          {categories.map((c) => (
            <li key={c.id} className="career-schedule-row__top">
              <div className="planner-cat-list__meta">
                <CategoryChip category={c} />
                {c.isSystem ? (
                  <span className="type-caption">{t("planner.settings.system")}</span>
                ) : (
                  <span className="type-caption">{t("planner.settings.custom")}</span>
                )}
              </div>
              {!c.isSystem ? (
                <button
                  type="button"
                  className="ui-btn ui-btn--ghost ui-btn--sm"
                  onClick={() => setDeleteId(c.id)}
                >
                  {t("common.delete")}
                </button>
              ) : null}
            </li>
          ))}
        </ul>
        <form className="stack" onSubmit={onAdd}>
          <Field label={t("planner.settings.newCategory")}>
            <TextInput value={name} onChange={(e) => setName(e.target.value)} required />
          </Field>
          <Field label={t("planner.settings.color")}>
            <input
              type="color"
              value={color}
              onChange={(e) => setColor(e.target.value)}
              className="planner-color"
            />
          </Field>
          <button type="submit" className="ui-btn ui-btn--primary ui-btn--block">
            {t("planner.settings.addCategory")}
          </button>
        </form>
      </section>

      <section className="planner-panel rise">
        <h2 className="planner-panel__title">{t("planner.settings.notifications")}</h2>
        <p className="type-caption">{t("planner.settings.notificationsHint")}</p>
        <label className="planner-toggle">
          <input
            type="checkbox"
            checked={notifyEnabled}
            onChange={(e) => setNotifyEnabled(e.target.checked)}
          />
          {t("planner.settings.enableReminders")}
        </label>
        <Field label={t("planner.settings.defaultReminder")}>
          <TextInput
            type="number"
            min={5}
            value={defaultMinutes}
            onChange={(e) => setDefaultMinutes(e.target.value)}
          />
        </Field>
        <p className="type-caption">
          {permission === "granted"
            ? t("planner.settings.permissionGranted")
            : permission === "unsupported"
              ? t("planner.settings.permissionUnsupported")
              : t("planner.settings.permissionNeeded")}
        </p>
        {permission !== "granted" && permission !== "unsupported" ? (
          <button type="button" className="ui-btn ui-btn--primary" onClick={() => void enableNotifications()}>
            {t("planner.settings.requestPermission")}
          </button>
        ) : null}
        <p className="type-caption">{t("planner.settings.iosHint")}</p>
      </section>

      <section className="planner-panel rise">
        <h2 className="planner-panel__title">{t("planner.settings.timezone")}</h2>
        <p className="type-caption">{t("planner.settings.timezoneHint")}</p>
      </section>

      <ConfirmModal
        open={Boolean(pendingDelete)}
        title={t("planner.settings.deleteCategory")}
        body={t("planner.settings.deleteCategoryBody", { name: pendingDelete?.name ?? "" })}
        confirmLabel={t("common.delete")}
        cancelLabel={t("common.cancel")}
        onCancel={() => setDeleteId(null)}
        onConfirm={() => {
          if (deleteId) void removeCategory(deleteId);
          setDeleteId(null);
        }}
      />
    </div>
  );
}
