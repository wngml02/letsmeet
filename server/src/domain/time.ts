/** 시간은 자정부터 센 분(0~1440)이며 30분 단위입니다. */
export const DAY_START = 0;
export const DAY_END = 1440;
export const TIME_STEP = 30;

export interface TimeRange {
  start: number;
  end: number;
}

/** 비워 둔 시작은 0, 비워 둔 끝은 1440으로 봅니다. 구간은 반열린 [start, end)입니다. */
export function toRange(startMin: number | null, endMin: number | null): TimeRange {
  return { start: startMin ?? DAY_START, end: endMin ?? DAY_END };
}
