import { ensureSchema } from "@/db/client";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await ensureSchema();
    return Response.json({
      ok: true,
      provider: "turso",
      tables: [
        "users",
        "settings",
        "location",
        "app_state",
        "prayer_logs",
        "semesters",
        "semester_breaks",
        "courses",
        "course_sessions",
        "study_deadlines",
        "planner_categories",
        "planner_tasks",
        "planner_reviews",
        "career_profile",
        "german_vocab_progress",
        "german_grammar_progress",
        "german_sessions",
        "german_answer_attempts",
        "job_applications",
        "push_subscriptions",
        "notification_schedules",
      ],
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return Response.json({ ok: false, error: message }, { status: 500 });
  }
}
