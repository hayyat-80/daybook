/** Check if HH:mm is due within a cron window in the given timezone. */
export function isScheduleDue(input: {
  time: string;
  daysOfWeek: number[];
  timezone: string;
  now?: Date;
  windowMinutes?: number;
}): boolean {
  const now = input.now ?? new Date();
  const windowMinutes = input.windowMinutes ?? 15;
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: input.timezone,
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(now);
  const map = Object.fromEntries(parts.map((p) => [p.type, p.value]));
  const weekdayMap: Record<string, number> = {
    Mon: 1,
    Tue: 2,
    Wed: 3,
    Thu: 4,
    Fri: 5,
    Sat: 6,
    Sun: 0,
  };
  const dow = weekdayMap[map.weekday ?? ""] ?? -1;
  if (!input.daysOfWeek.includes(dow)) return false;

  const [th, tm] = input.time.split(":").map(Number);
  const nowMins = Number(map.hour) * 60 + Number(map.minute);
  const target = th * 60 + tm;
  const delta = nowMins - target;
  return delta >= 0 && delta < windowMinutes;
}
