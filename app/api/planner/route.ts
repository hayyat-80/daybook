import { getPlanner, savePlanner } from "@/db/repositories/planner";
import { StaleWriteError } from "@/db/repositories/safety";
import { withUserApi } from "@/lib/apiHttp";
import type { PlannerSnapshot } from "@/types/planner";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const GET = withUserApi(async (_request, userId) => {
  const planner = await getPlanner(userId);
  return Response.json({ planner });
});

export const PUT = withUserApi(async (request, userId) => {
  const body = (await request.json()) as {
    planner?: PlannerSnapshot;
    knownCount?: number;
  };
  if (!body.planner || !Array.isArray(body.planner.tasks)) {
    return Response.json({ error: "Missing planner" }, { status: 400 });
  }
  try {
    await savePlanner(
      userId,
      {
        categories: body.planner.categories ?? [],
        tasks: body.planner.tasks,
        reviews: body.planner.reviews ?? [],
      },
      body.knownCount ?? 0,
    );
    return Response.json({ ok: true });
  } catch (error) {
    if (error instanceof StaleWriteError) {
      return Response.json({ error: error.message }, { status: error.status });
    }
    throw error;
  }
});
