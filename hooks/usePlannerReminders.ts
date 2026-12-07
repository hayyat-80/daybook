"use client";

import { useEffect, useRef } from "react";

import { useAppStore } from "@/stores/appStore";
import { usePlannerStore } from "@/stores/plannerStore";
import { dateKeyFromDate } from "@/services/tracking/prayerLog";

const FIRED_KEY = "@tracker/planner_reminder_fired";

function loadFired(): Set<string> {
  if (typeof window === "undefined") return new Set();
  try {
    const raw = window.localStorage.getItem(FIRED_KEY);
    if (!raw) return new Set();
    return new Set(JSON.parse(raw) as string[]);
  } catch {
    return new Set();
  }
}

function saveFired(set: Set<string>) {
  if (typeof window === "undefined") return;
  const trimmed = [...set].slice(-200);
  window.localStorage.setItem(FIRED_KEY, JSON.stringify(trimmed));
}

function nowParts(timezone: string): { dateKey: string; minutes: number } {
  try {
    const fmt = new Intl.DateTimeFormat("en-GB", {
      timeZone: timezone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    });
    const parts = Object.fromEntries(
      fmt.formatToParts(new Date()).map((p) => [p.type, p.value]),
    );
    const dateKey = `${parts.year}-${parts.month}-${parts.day}`;
    const minutes = Number(parts.hour) * 60 + Number(parts.minute);
    return { dateKey, minutes };
  } catch {
    const now = new Date();
    return {
      dateKey: dateKeyFromDate(now),
      minutes: now.getHours() * 60 + now.getMinutes(),
    };
  }
}

/** Local notification tick for planner reminders (iOS Home Screen / browsers with Notification API). */
export function usePlannerReminders(enabled: boolean) {
  const tasks = usePlannerStore((s) => s.tasks);
  const hydrated = usePlannerStore((s) => s.hydrated);
  const timezone = useAppStore((s) => s.location.timezone) || "Europe/Berlin";
  const firedRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    firedRef.current = loadFired();
  }, []);

  useEffect(() => {
    if (!enabled || !hydrated) return;
    if (typeof Notification === "undefined" || Notification.permission !== "granted") return;

    const tick = () => {
      const { dateKey, minutes } = nowParts(timezone);
      let changed = false;

      for (const task of tasks) {
        if (task.status === "completed" || task.status === "cancelled") continue;
        if (!task.date || task.date !== dateKey) continue;
        const start = task.startTime
          ? (() => {
              const [h, m] = task.startTime.split(":").map(Number);
              return h * 60 + m;
            })()
          : 9 * 60;

        for (const rem of task.reminders) {
          const fireAt = start - rem.minutesBefore;
          const key = `${task.id}:${rem.id}:${dateKey}:${fireAt}`;
          if (firedRef.current.has(key)) continue;
          if (minutes < fireAt || minutes > fireAt + 2) continue;

          const when =
            rem.minutesBefore >= 60
              ? `in ${Math.round(rem.minutesBefore / 60)} hour(s)`
              : `in ${rem.minutesBefore} minutes`;
          try {
            new Notification(task.title, {
              body: task.location
                ? `${task.title} ${when}${task.location ? ` · ${task.location}` : ""}`
                : `Reminder: ${task.title} ${when}`,
              tag: key,
            });
            firedRef.current.add(key);
            changed = true;
          } catch {
            // ignore
          }
        }
      }

      if (changed) saveFired(firedRef.current);
    };

    tick();
    const id = window.setInterval(tick, 30_000);
    return () => window.clearInterval(id);
  }, [enabled, hydrated, tasks, timezone]);
}
