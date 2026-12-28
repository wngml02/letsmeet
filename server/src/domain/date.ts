/**
 * 날짜는 앱 전체에서 YYYY-MM-DD 문자열로 다루고, Prisma와 주고받을 때만 Date로 바꿉니다.
 * Prisma는 DATE 열을 UTC 자정의 Date로 표현하므로 항상 UTC 기준으로 변환해야 하루가 밀리지 않습니다.
 */
export function toDbDate(date: string): Date {
  return new Date(`${date}T00:00:00.000Z`);
}

export function fromDbDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/** 형식뿐 아니라 실제로 있는 날짜인지 확인합니다(2026-02-30은 거부). */
export function isValidDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = toDbDate(value);
  return !Number.isNaN(parsed.getTime()) && fromDbDate(parsed) === value;
}

export function addDays(date: string, days: number): string {
  const d = toDbDate(date);
  d.setUTCDate(d.getUTCDate() + days);
  return fromDbDate(d);
}

export function addYears(date: string, years: number): string {
  const d = toDbDate(date);
  d.setUTCFullYear(d.getUTCFullYear() + years);
  return fromDbDate(d);
}
