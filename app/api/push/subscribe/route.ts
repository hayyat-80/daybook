import { deletePushSubscription, upsertPushSubscription } from "@/db/repositories/push";
import { withUserApi } from "@/lib/apiHttp";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const POST = withUserApi(async (request, userId) => {
  const body = (await request.json()) as {
    endpoint?: string;
    keys?: { p256dh?: string; auth?: string };
  };
  if (!body.endpoint || !body.keys?.p256dh || !body.keys?.auth) {
    return Response.json({ error: "Invalid subscription" }, { status: 400 });
  }
  const record = await upsertPushSubscription(userId, {
    endpoint: body.endpoint,
    p256dh: body.keys.p256dh,
    auth: body.keys.auth,
    userAgent: request.headers.get("user-agent") ?? "",
  });
  return Response.json({ ok: true, id: record.id });
});

export const DELETE = withUserApi(async (request, userId) => {
  const body = (await request.json()) as { endpoint?: string };
  if (!body.endpoint) return Response.json({ error: "Missing endpoint" }, { status: 400 });
  await deletePushSubscription(userId, body.endpoint);
  return Response.json({ ok: true });
});
