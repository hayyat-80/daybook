export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const key = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY?.trim() ?? "";
  return Response.json({
    publicKey: key,
    configured: Boolean(key && process.env.VAPID_PRIVATE_KEY?.trim()),
  });
}
