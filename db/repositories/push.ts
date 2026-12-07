import { and, eq } from "drizzle-orm";

import { ensureSchema, getDb } from "@/db/client";
import { pushSubscriptions } from "@/db/schema";
import { createId } from "@/services/timetable/recurrence";
import type { PushSubscriptionRecord } from "@/types/career";

export async function listPushSubscriptions(userId: string): Promise<PushSubscriptionRecord[]> {
  await ensureSchema();
  const db = getDb();
  const rows = await db.select().from(pushSubscriptions).where(eq(pushSubscriptions.userId, userId));
  return rows.map((r) => ({
    id: r.id,
    endpoint: r.endpoint,
    p256dh: r.p256dh,
    auth: r.auth,
    userAgent: r.userAgent,
    createdAt: r.createdAt,
  }));
}

export async function listAllPushSubscriptions(): Promise<(PushSubscriptionRecord & { userId: string })[]> {
  await ensureSchema();
  const db = getDb();
  const rows = await db.select().from(pushSubscriptions);
  return rows.map((r) => ({
    id: r.id,
    userId: r.userId,
    endpoint: r.endpoint,
    p256dh: r.p256dh,
    auth: r.auth,
    userAgent: r.userAgent,
    createdAt: r.createdAt,
  }));
}

export async function upsertPushSubscription(
  userId: string,
  input: { endpoint: string; p256dh: string; auth: string; userAgent: string },
): Promise<PushSubscriptionRecord> {
  await ensureSchema();
  const db = getDb();
  const existing = await db
    .select()
    .from(pushSubscriptions)
    .where(and(eq(pushSubscriptions.userId, userId), eq(pushSubscriptions.endpoint, input.endpoint)))
    .limit(1);
  if (existing[0]) {
    await db
      .update(pushSubscriptions)
      .set({ p256dh: input.p256dh, auth: input.auth, userAgent: input.userAgent })
      .where(eq(pushSubscriptions.id, existing[0].id));
    return {
      id: existing[0].id,
      endpoint: input.endpoint,
      p256dh: input.p256dh,
      auth: input.auth,
      userAgent: input.userAgent,
      createdAt: existing[0].createdAt,
    };
  }
  const id = createId("psub");
  const createdAt = new Date().toISOString();
  await db.insert(pushSubscriptions).values({
    id,
    userId,
    endpoint: input.endpoint,
    p256dh: input.p256dh,
    auth: input.auth,
    userAgent: input.userAgent,
    createdAt,
  });
  return { id, endpoint: input.endpoint, p256dh: input.p256dh, auth: input.auth, userAgent: input.userAgent, createdAt };
}

export async function deletePushSubscription(userId: string, endpoint: string): Promise<void> {
  await ensureSchema();
  const db = getDb();
  await db
    .delete(pushSubscriptions)
    .where(and(eq(pushSubscriptions.userId, userId), eq(pushSubscriptions.endpoint, endpoint)));
}
