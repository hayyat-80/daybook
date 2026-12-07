"use client";

import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

import { ReminderScheduleList } from "@/components/career/ReminderScheduleList";
import { createId } from "@/services/timetable/recurrence";
import { useCareerStore } from "@/stores/careerStore";
import type { NotificationSchedule } from "@/types/career";

function urlBase64ToUint8Array(base64String: string) {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(base64);
  const out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

export default function CareerNotificationsPage() {
  const { t } = useTranslation();
  const schedules = useCareerStore((s) => s.schedules);
  const setSchedules = useCareerStore((s) => s.setSchedules);
  const [permission, setPermission] = useState<NotificationPermission | "unsupported">(() => {
    if (typeof window === "undefined" || typeof Notification === "undefined") return "unsupported";
    return Notification.permission;
  });
  const [configured, setConfigured] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const jobSchedules = schedules.filter((s) => s.category !== "german");

  useEffect(() => {
    let cancelled = false;
    void fetch("/api/push/vapid")
      .then((r) => r.json())
      .then((d: { configured?: boolean }) => {
        if (!cancelled) setConfigured(Boolean(d.configured));
      })
      .catch(() => {
        if (!cancelled) setConfigured(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  async function enablePush() {
    setBusy(true);
    setStatus(null);
    try {
      if (typeof Notification === "undefined" || !("serviceWorker" in navigator) || !("PushManager" in window)) {
        setPermission("unsupported");
        setStatus(t("career.push.unsupported"));
        return;
      }
      const perm = await Notification.requestPermission();
      setPermission(perm);
      if (perm !== "granted") {
        setStatus(t("career.push.denied"));
        return;
      }
      const reg = await navigator.serviceWorker.register("/sw.js");
      await navigator.serviceWorker.ready;
      const vapid = (await (await fetch("/api/push/vapid")).json()) as { publicKey?: string };
      if (!vapid.publicKey) {
        setStatus(t("career.push.notConfigured"));
        return;
      }
      const sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(vapid.publicKey),
      });
      const json = sub.toJSON();
      const res = await fetch("/api/push/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({
          endpoint: json.endpoint,
          keys: json.keys,
        }),
      });
      if (!res.ok) throw new Error("subscribe failed");
      setStatus(t("career.push.enabled"));
    } catch {
      setStatus(t("career.push.failed"));
    } finally {
      setBusy(false);
    }
  }

  async function sendTest() {
    setBusy(true);
    try {
      const res = await fetch("/api/push/test", { method: "POST", credentials: "same-origin" });
      const data = (await res.json()) as { sent?: number; error?: string };
      setStatus(res.ok ? t("career.push.testSent", { count: data.sent ?? 0 }) : data.error ?? t("career.push.failed"));
    } catch {
      setStatus(t("career.push.failed"));
    } finally {
      setBusy(false);
    }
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
      category: "jobs",
      time: "18:00",
      daysOfWeek: [1, 2, 3, 4, 5],
      enabled: true,
      timezone: "Europe/Berlin",
      label: "Job reminder",
    };
    void setSchedules([...schedules, next]);
  }

  return (
    <div className="planner-page stack">
      <section className="planner-panel rise stack">
        <h2 className="planner-panel__title">{t("career.push.title")}</h2>
        <p className="type-caption">{t("career.push.iosHint")}</p>
        <ol className="career-a2hs">
          <li>{t("career.push.a2hs1")}</li>
          <li>{t("career.push.a2hs2")}</li>
          <li>{t("career.push.a2hs3")}</li>
        </ol>
        <p className="type-caption">
          {configured ? t("career.push.serverReady") : t("career.push.notConfigured")}
        </p>
        <p className="type-caption">
          {permission === "granted"
            ? t("career.push.permissionGranted")
            : permission === "unsupported"
              ? t("career.push.unsupported")
              : t("career.push.permissionNeeded")}
        </p>
        <div className="planner-quick__actions">
          <button type="button" className="ui-btn ui-btn--primary" disabled={busy} onClick={() => void enablePush()}>
            {t("career.push.enable")}
          </button>
          <button type="button" className="ui-btn ui-btn--ghost" disabled={busy} onClick={() => void sendTest()}>
            {t("career.push.test")}
          </button>
        </div>
        {status ? <p className="type-caption">{status}</p> : null}
      </section>

      <ReminderScheduleList
        title={t("career.push.schedules")}
        addLabel={t("career.push.addSchedule")}
        emptyLabel={t("career.push.noSchedules")}
        items={jobSchedules}
        onAdd={addSchedule}
        onUpdate={updateSchedule}
        onDelete={deleteSchedule}
      />
    </div>
  );
}
