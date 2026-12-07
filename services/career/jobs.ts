import type { JobApplication } from "@/types/career";

export function normalizeJobKey(company: string, title: string): string {
  return `${company.trim().toLowerCase()}::${title.trim().toLowerCase()}`;
}

export function findDuplicateApplication(
  apps: JobApplication[],
  company: string,
  title: string,
  excludeId?: string,
): JobApplication | null {
  const key = normalizeJobKey(company, title);
  return (
    apps.find((a) => a.id !== excludeId && normalizeJobKey(a.company, a.title) === key) ?? null
  );
}
