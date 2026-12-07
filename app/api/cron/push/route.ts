import { getCareer } from "@/db/repositories/career";
import { listAllPushSubscriptions } from "@/db/repositories/push";
import { isScheduleDue } from "@/services/career/scheduleWindow";
import { sendPushToUser, isPushConfigured } from "@/services/push/webPush";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET?.trim();
  const auth = request.headers.get("authorization");
  if (secret && auth !== `Bearer ${secret}`) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!isPushConfigured()) {
    return Response.json({ ok: false, reason: "vapid_not_configured" });
  }

  const subs = await listAllPushSubscriptions();
  const userIds = [...new Set(subs.map((s) => s.userId))];
  let sent = 0;

  for (const userId of userIds) {
    const career = await getCareer(userId);
    for (const schedule of career.schedules) {
      if (!schedule.enabled) continue;
      if (
        !isScheduleDue({
          time: schedule.time,
          daysOfWeek: schedule.daysOfWeek,
          timezone: schedule.timezone || career.profile.timezone || "Europe/Berlin",
        })
      ) {
        continue;
      }
      const copy =
        schedule.category === "german"
          ? {
              title: "German lesson",
              body: schedule.label || "Time for your German lesson! Learn today’s words.",
              url: "/german/lesson",
            }
          : schedule.category === "jobs"
            ? {
                title: "Job applications",
                body: schedule.label || "You have applications waiting — open Career → Jobs.",
                url: "/career/jobs",
              }
            : {
                title: "Career reminder",
                body: schedule.label || "Check your Career dashboard.",
                url: "/career",
              };
      sent += await sendPushToUser(userId, copy);
    }

    const today = new Intl.DateTimeFormat("en-CA", {
      timeZone: career.profile.timezone || "Europe/Berlin",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(new Date());
    const dueFollowUps = career.applications.filter((a) => a.followUpDate === today);
    if (dueFollowUps.length > 0) {
      sent += await sendPushToUser(userId, {
        title: "Follow-up today",
        body: `Remember to follow up with ${dueFollowUps.length} compan${dueFollowUps.length === 1 ? "y" : "ies"} today.`,
        url: "/career/jobs",
      });
    }
  }

  return Response.json({ ok: true, users: userIds.length, sent });
}
