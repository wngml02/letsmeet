/** 날짜는 서버와 똑같이 YYYY-MM-DD 문자열로 다룹니다. */

/** 사용자 기기 기준 오늘. toISOString()은 UTC라서 한국의 새벽에는 어제가 나오므로 쓰지 않습니다. */
export function today(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

export function addDays(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"] as const;

/** 0(일)~6(토) */
export function weekdayOf(date: string): number {
  return new Date(`${date}T00:00:00Z`).getUTCDay();
}

export const monthOf = (date: string) => Number(date.slice(5, 7));
export const dayOf = (date: string) => Number(date.slice(8, 10));

/** 12월 27일 일요일 */
export function formatDate(date: string): string {
  return `${monthOf(date)}월 ${dayOf(date)}일 ${WEEKDAYS[weekdayOf(date)]}요일`;
}

const MAX_WEEKS_ON_ONE_PAGE = 6;

/** 후보 기간을 달력 페이지로 나눕니다. 짧으면 월이 바뀌어도 한 장에 이어서, 길면 월마다 한 장씩입니다. */
export function toCalendarPages(startDate: string, endDate: string): string[][] {
  const dates: string[] = [];
  for (let date = startDate; date <= endDate; date = addDays(date, 1)) dates.push(date);

  const weeks = Math.ceil((weekdayOf(startDate) + dates.length) / 7);
  if (weeks <= MAX_WEEKS_ON_ONE_PAGE) return [dates];
  const months = [...new Set(dates.map((date) => date.slice(0, 7)))];
  return months.map((month) => dates.filter((date) => date.startsWith(month)));
}

/** 27일. 기준 날짜와 달이 다르면 1월 2일처럼 달도 적습니다. */
export function shortDate(date: string, base: string): string {
  const day = `${dayOf(date)}일`;
  return date.slice(0, 7) === base.slice(0, 7) ? day : `${monthOf(date)}월 ${day}`;
}
