export function normalizeAnswer(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[.!?,;:]+$/g, "")
    .replace(/\s+/g, " ");
}

export function answersMatch(user: string, expected: string): boolean {
  const a = normalizeAnswer(user);
  const b = normalizeAnswer(expected);
  if (!a || !b) return false;
  if (a === b) return true;
  if (a.includes(b) || b.includes(a)) return true;
  return false;
}

export function conversationMatch(user: string, accepted: string[]): boolean {
  const a = normalizeAnswer(user);
  if (!a) return false;
  return accepted.some((token) => a.includes(normalizeAnswer(token)));
}

export function percent(correct: number, total: number): number {
  if (total <= 0) return 0;
  return Math.round((correct / total) * 100);
}
