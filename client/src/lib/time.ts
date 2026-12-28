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
function clock(min: number): string {
  const hour = Math.floor(min / 60);
  return min % 60 === 0 ? `${hour}시` : `${hour}:${min % 60}`;
}

export const START_TIMES = Array.from({ length: DAY_END / STEP }, (_, i) => i * STEP);
export const END_TIMES = START_TIMES.map((min) => min + STEP);
