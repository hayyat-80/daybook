import { getCareer, saveCareer } from "@/db/repositories/career";
import { StaleWriteError } from "@/db/repositories/safety";
import { withUserApi } from "@/lib/apiHttp";
import type { CareerSnapshot } from "@/types/career";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const GET = withUserApi(async (_request, userId) => {
  const career = await getCareer(userId);
  return Response.json({ career });
});

export const PUT = withUserApi(async (request, userId) => {
  const body = (await request.json()) as { career?: CareerSnapshot; knownCount?: number };
  if (!body.career || !Array.isArray(body.career.applications)) {
    return Response.json({ error: "Missing career" }, { status: 400 });
  }
  try {
    await saveCareer(userId, body.career, body.knownCount ?? 0);
    return Response.json({ ok: true });
  } catch (error) {
    if (error instanceof StaleWriteError) {
      return Response.json({ error: error.message }, { status: error.status });
    }
    throw error;
  }
});
