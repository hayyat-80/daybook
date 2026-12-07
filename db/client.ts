import { config as loadEnv } from "dotenv";
import { createClient, type Client } from "@libsql/client";
import { drizzle, type LibSQLDatabase } from "drizzle-orm/libsql";

import { migrateUserScope } from "@/db/migrateUserScope";
import * as schema from "./schema";

loadEnv({ quiet: true });

type Db = LibSQLDatabase<typeof schema>;

let cached: { db: Db; client: Client } | null = null;
let schemaReady = false;

function ensureClient(): Client {
  if (cached) return cached.client;

  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error("DATABASE_URL is not set. Check your .env file.");
  }

  const client = createClient({
    url,
    authToken: process.env.DATABASE_AUTH_TOKEN,
  });

  cached = {
    client,
    db: drizzle(client, { schema }),
  };
  return client;
}

export function getDb(): Db {
  ensureClient();
  return cached!.db;
}

export function getClient(): Client {
  return ensureClient();
}

const DDL = [
  `CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY NOT NULL,
    email TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'user',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS settings (
    user_id TEXT PRIMARY KEY NOT NULL,
    calculation_method TEXT NOT NULL,
    madhab TEXT NOT NULL,
    high_latitude_rule TEXT NOT NULL,
    adjustments_json TEXT NOT NULL,
    appearance TEXT NOT NULL,
    language TEXT NOT NULL,
    haptic_feedback INTEGER NOT NULL,
    sound_enabled INTEGER NOT NULL,
    first_day_of_week INTEGER NOT NULL,
    auto_location_updates INTEGER NOT NULL,
    notifications_json TEXT NOT NULL,
    updated_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS location (
    user_id TEXT PRIMARY KEY NOT NULL,
    latitude REAL NOT NULL,
    longitude REAL NOT NULL,
    city TEXT NOT NULL,
    country TEXT NOT NULL,
    timezone TEXT NOT NULL,
    source TEXT NOT NULL,
    updated_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS app_state (
    user_id TEXT PRIMARY KEY NOT NULL,
    onboarding_complete INTEGER NOT NULL DEFAULT 0,
    active_semester_id TEXT
  )`,
  `CREATE TABLE IF NOT EXISTS prayer_logs (
    user_id TEXT NOT NULL,
    date_key TEXT NOT NULL,
    fajr TEXT NOT NULL,
    dhuhr TEXT NOT NULL,
    asr TEXT NOT NULL,
    maghrib TEXT NOT NULL,
    isha TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    PRIMARY KEY (user_id, date_key)
  )`,
  `CREATE TABLE IF NOT EXISTS semesters (
    id TEXT PRIMARY KEY NOT NULL,
    user_id TEXT NOT NULL,
    name TEXT NOT NULL,
    start_date TEXT,
    end_date TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS semester_breaks (
    id TEXT PRIMARY KEY NOT NULL,
    semester_id TEXT NOT NULL,
    name TEXT NOT NULL,
    start_date TEXT NOT NULL,
    end_date TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS courses (
    id TEXT PRIMARY KEY NOT NULL,
    user_id TEXT NOT NULL,
    semester_id TEXT NOT NULL,
    title TEXT NOT NULL,
    color TEXT NOT NULL,
    mandatory INTEGER NOT NULL DEFAULT 0,
    note TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS course_sessions (
    id TEXT PRIMARY KEY NOT NULL,
    course_id TEXT NOT NULL,
    label TEXT NOT NULL,
    room TEXT NOT NULL DEFAULT '',
    start_time TEXT NOT NULL,
    end_time TEXT NOT NULL,
    recurrence TEXT NOT NULL,
    dates_json TEXT,
    weekday INTEGER,
    start_date TEXT,
    end_date TEXT,
    enabled INTEGER NOT NULL DEFAULT 1
  )`,
  `CREATE TABLE IF NOT EXISTS study_deadlines (
    id TEXT PRIMARY KEY NOT NULL,
    user_id TEXT NOT NULL,
    title TEXT NOT NULL,
    due_date TEXT NOT NULL,
    note TEXT,
    done INTEGER NOT NULL DEFAULT 0,
    course_id TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS planner_categories (
    id TEXT PRIMARY KEY NOT NULL,
    user_id TEXT NOT NULL,
    key TEXT NOT NULL,
    name TEXT NOT NULL,
    icon TEXT NOT NULL,
    color TEXT NOT NULL,
    is_system INTEGER NOT NULL DEFAULT 0,
    sort_order INTEGER NOT NULL DEFAULT 0
  )`,
  `CREATE TABLE IF NOT EXISTS planner_tasks (
    id TEXT PRIMARY KEY NOT NULL,
    user_id TEXT NOT NULL,
    title TEXT NOT NULL,
    description TEXT,
    category_key TEXT NOT NULL,
    date TEXT,
    start_time TEXT,
    end_time TEXT,
    duration_minutes INTEGER,
    location TEXT,
    priority TEXT NOT NULL DEFAULT 'medium',
    status TEXT NOT NULL DEFAULT 'not_started',
    notes TEXT,
    url TEXT,
    subtasks_json TEXT NOT NULL DEFAULT '[]',
    reminders_json TEXT NOT NULL DEFAULT '[]',
    recurrence_json TEXT NOT NULL DEFAULT '{"kind":"none"}',
    source_type TEXT NOT NULL DEFAULT 'planner',
    source_id TEXT,
    completed_at TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS planner_reviews (
    id TEXT PRIMARY KEY NOT NULL,
    user_id TEXT NOT NULL,
    date_key TEXT NOT NULL,
    kind TEXT NOT NULL,
    payload_json TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS career_profile (
    user_id TEXT PRIMARY KEY NOT NULL,
    payload_json TEXT NOT NULL,
    updated_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS german_vocab_progress (
    user_id TEXT NOT NULL,
    word_id TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'new',
    correct_count INTEGER NOT NULL DEFAULT 0,
    incorrect_count INTEGER NOT NULL DEFAULT 0,
    difficult INTEGER NOT NULL DEFAULT 0,
    next_review_at TEXT,
    last_seen_at TEXT,
    introduced_on TEXT,
    PRIMARY KEY (user_id, word_id)
  )`,
  `CREATE TABLE IF NOT EXISTS german_grammar_progress (
    user_id TEXT NOT NULL,
    topic_id TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'locked',
    score INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY (user_id, topic_id)
  )`,
  `CREATE TABLE IF NOT EXISTS german_sessions (
    id TEXT PRIMARY KEY NOT NULL,
    user_id TEXT NOT NULL,
    date_key TEXT NOT NULL,
    phases_json TEXT NOT NULL DEFAULT '{}',
    vocab_score INTEGER NOT NULL DEFAULT 0,
    grammar_score INTEGER NOT NULL DEFAULT 0,
    test_score INTEGER NOT NULL DEFAULT 0,
    streak_eligible INTEGER NOT NULL DEFAULT 0,
    completed INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS german_answer_attempts (
    id TEXT PRIMARY KEY NOT NULL,
    user_id TEXT NOT NULL,
    session_id TEXT NOT NULL,
    prompt_type TEXT NOT NULL,
    prompt_id TEXT NOT NULL,
    user_answer TEXT NOT NULL,
    correct INTEGER NOT NULL,
    feedback_json TEXT NOT NULL DEFAULT '{}',
    created_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS job_applications (
    id TEXT PRIMARY KEY NOT NULL,
    user_id TEXT NOT NULL,
    company TEXT NOT NULL,
    title TEXT NOT NULL,
    description_or_url TEXT NOT NULL DEFAULT '',
    location TEXT NOT NULL DEFAULT '',
    job_type TEXT NOT NULL DEFAULT '',
    skills_json TEXT NOT NULL DEFAULT '[]',
    required_german_level TEXT NOT NULL DEFAULT '',
    application_date TEXT,
    status TEXT NOT NULL DEFAULT 'interested',
    contact TEXT NOT NULL DEFAULT '',
    follow_up_date TEXT,
    interview_date TEXT,
    deadline TEXT,
    notes TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS push_subscriptions (
    id TEXT PRIMARY KEY NOT NULL,
    user_id TEXT NOT NULL,
    endpoint TEXT NOT NULL,
    p256dh TEXT NOT NULL,
    auth TEXT NOT NULL,
    user_agent TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS notification_schedules (
    id TEXT PRIMARY KEY NOT NULL,
    user_id TEXT NOT NULL,
    category TEXT NOT NULL,
    time TEXT NOT NULL,
    days_of_week_json TEXT NOT NULL DEFAULT '[1,2,3,4,5]',
    enabled INTEGER NOT NULL DEFAULT 1,
    timezone TEXT NOT NULL DEFAULT 'Europe/Berlin',
    label TEXT NOT NULL DEFAULT ''
  )`,
  `DROP TABLE IF EXISTS kv_store`,
];

/** Create domain tables if missing, then migrate legacy unscoped rows. */
export async function ensureSchema(): Promise<void> {
  getDb();
  if (!schemaReady) {
    for (const sql of DDL) {
      await cached!.client.execute(sql);
    }
    schemaReady = true;
  }
  // Idempotent — runs again once the data-owner account exists.
  await migrateUserScope(cached!.client);
}
