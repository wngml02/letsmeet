/** 시간은 서버와 똑같이 자정부터 센 분(0~1440)이며 30분 단위입니다. */
const DAY_END = 1440;
const STEP = 30;

/** 오후 6:00 */
export function formatTime(min: number): string {
  if (min === DAY_END) return "밤 12:00";
  const hour = Math.floor(min / 60);
  return `${hour < 12 ? "오전" : "오후"} ${hour % 12 || 12}:${String(min % 60).padStart(2, "0")}`;
}

/** 달력 칸에 넣을 짧은 표기. 칸이 좁아서 30분이 섞인 구간만 두 줄로 나눕니다. */
export function shortRange(start: number | null, end: number | null): string[] {
  if (start === null && end === null) return ["종일"];
  if (end === null) return [`${clock(start!)}~`];
  if (start === null) return [`~${clock(end)}`];
  if (start % 60 === 0 && end % 60 === 0) return [`${start / 60}~${end / 60}시`];
  return [clock(start), `~${clock(end)}`];
}

/** 18시, 18:30 */
export function clock(min: number): string {
  const hour = Math.floor(min / 60);
  return min % 60 === 0 ? `${hour}시` : `${hour}:${min % 60}`;
}

export const START_TIMES = Array.from({ length: DAY_END / STEP }, (_, i) => i * STEP);
export const END_TIMES = START_TIMES.map((min) => min + STEP);

/** 하루 중 언제인지 부르는 말 */
export function periodOf(min: number): string {
  const hour = Math.floor(min / 60);
  if (hour < 6) return "새벽";
  if (hour < 12) return "오전";
  if (hour === 12) return "낮";
  if (hour < 18) return "오후";
  return hour < 21 ? "저녁" : "밤";
}

/** 저녁 6시, 오후 2시 30분 */
export function speak(min: number, withPeriod = true): string {
  const minutes = min % 60 === 0 ? "" : ` ${min % 60}분`;
  return `${withPeriod ? `${periodOf(min)} ` : ""}${Math.floor(min / 60) % 12 || 12}시${minutes}`;
}

/** 저녁 6시부터 10시까지. 하루의 처음과 끝에 닿은 쪽은 제한이 없는 것으로 보고 뺍니다. */
export function speakRange(start: number, end: number): string {
  if (start === 0 && end === DAY_END) return "하루 종일";
  if (end === DAY_END) return `${speak(start)}부터`;
  if (start === 0) return `${speak(end)}까지`;
  // 둘 다 오전이거나 둘 다 오후면 뒤쪽의 "저녁", "밤"을 생략해도 뜻이 통합니다.
  const sameHalf = start < 720 === end < 720;
  return `${speak(start)}부터 ${speak(end, !sameHalf)}까지`;
}

/** 18~22시, 19시~, 종일. 하루의 처음과 끝은 제한 없음으로 봅니다. */
export function rangeText(start: number, end: number): string {
  return shortRange(start || null, end === DAY_END ? null : end).join("");
}
