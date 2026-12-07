import * as webpush from "web-push";

import { listAllPushSubscriptions, listPushSubscriptions } from "@/db/repositories/push";

export function isPushConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY?.trim() &&
      process.env.VAPID_PRIVATE_KEY?.trim() &&
      process.env.VAPID_SUBJECT?.trim(),
  );
}

function configure() {
  if (!isPushConfigured()) throw new Error("VAPID keys are not configured");
  webpush.setVapidDetails(
    process.env.VAPID_SUBJECT!,
    process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!,
    process.env.VAPID_PRIVATE_KEY!,
  );
}

export async function sendPushToUser(
  userId: string,
  payload: { title: string; body: string; url?: string },
): Promise<number> {
  if (!isPushConfigured()) return 0;
  configure();
  const subs = await listPushSubscriptions(userId);
  let sent = 0;
  for (const sub of subs) {
    try {
      await webpush.sendNotification(
        {
          endpoint: sub.endpoint,
          keys: { p256dh: sub.p256dh, auth: sub.auth },
        },
        JSON.stringify(payload),
      );
      sent += 1;
    } catch {
      // ignore expired endpoints for now
    }
  }
  return sent;
}

export async function sendPushToAll(payload: { title: string; body: string; url?: string }): Promise<number> {
  if (!isPushConfigured()) return 0;
  configure();
  const subs = await listAllPushSubscriptions();
  let sent = 0;
  for (const sub of subs) {
    try {
      await webpush.sendNotification(
        {
          endpoint: sub.endpoint,
          keys: { p256dh: sub.p256dh, auth: sub.auth },
        },
        JSON.stringify(payload),
      );
      sent += 1;
    } catch {
      // ignore
    }
  }
  return sent;
}
