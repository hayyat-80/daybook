import { sendPushToUser, isPushConfigured } from "@/services/push/webPush";
import { withUserApi } from "@/lib/apiHttp";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const POST = withUserApi(async (_request, userId) => {
  if (!isPushConfigured()) {
    return Response.json(
      { error: "Push is not configured. Set VAPID keys on the server." },
      { status: 503 },
    );
  }
  const sent = await sendPushToUser(userId, {
    title: "Daybook",
    body: "Test notification — Daybook reminders are ready.",
    url: "/career",
  });
  return Response.json({ ok: true, sent });
});
