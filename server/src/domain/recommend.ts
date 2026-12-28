import { DAY_END, DAY_START, toRange } from "./time.js";

export type Status = "AVAILABLE" | "MAYBE" | "UNAVAILABLE";

export interface Response {
  participantId: string;
  date: string;
  status: Status;
  startMin: number | null;
  endMin: number | null;
}

/** 인원 구성이 같은 연속 구간 [startMin, endMin). 값은 참여자 ID입니다. */
export interface Segment {
  startMin: number;
  endMin: number;
  available: string[];
  maybe: string[];
  unavailable: string[];
}

export interface DayResult {
  date: string;
  /** 동시에 가능한 최대 인원 (달력 숫자) */
  maxAvailable: number;
  /** 추천 후보가 되는 대표 구간. 가능한 사람이 없으면 null */
  best: Segment | null;
}

export interface Recommendation extends Segment {
  date: string;
}

/** 응답 전체를 날짜별 결과(날짜 오름차순)로 바꿉니다. 응답이 없는 날짜는 결과에 없습니다. */
export function analyzeDays(responses: Response[]): DayResult[] {
  const byDate = new Map<string, Response[]>();
  for (const r of responses) {
    const list = byDate.get(r.date);
    if (list) list.push(r);
    else byDate.set(r.date, [r]);
  }
  return [...byDate.entries()]
    .sort(([a], [b]) => compareText(a, b))
    .map(([date, list]) => {
      const segments = buildSegments(list);
      return {
        date,
        maxAvailable: Math.max(0, ...segments.map((s) => s.available.length)),
        best: segments.toSorted(compareSegments)[0] ?? null,
      };
    });
}

/** 날짜마다 대표 구간 하나만 후보로 올려 상위 limit개를 고릅니다. */
export function recommend(days: DayResult[], limit = 3): Recommendation[] {
  return days
    .flatMap((day) => (day.best ? [{ date: day.date, ...day.best }] : []))
    .sort(compareRecommendations)
    .slice(0, limit);
}

/** 한 날짜의 응답을 시작·끝 경계로 나눈 뒤, 구성이 같은 이웃 구간을 합칩니다. 가능 0명인 구간은 뺍니다. */
export function buildSegments(responses: Response[]): Segment[] {
  const people = responses.map((r) => ({
    id: r.participantId,
    status: r.status,
    range: toRange(r.startMin, r.endMin),
  }));

  const boundaries = [
    ...new Set([DAY_START, DAY_END, ...people.flatMap((p) => [p.range.start, p.range.end])]),
  ].sort((a, b) => a - b);

  const merged: Segment[] = [];
  for (let i = 0; i + 1 < boundaries.length; i++) {
    const start = boundaries[i]!;
    const end = boundaries[i + 1]!;
    const segment: Segment = { startMin: start, endMin: end, available: [], maybe: [], unavailable: [] };

    for (const p of people) {
      const covers = p.range.start <= start && end <= p.range.end;
      if (covers && p.status === "AVAILABLE") segment.available.push(p.id);
      else if (covers && p.status === "MAYBE") segment.maybe.push(p.id);
      else segment.unavailable.push(p.id);
    }

    const prev = merged.at(-1);
    if (prev && sameComposition(prev, segment)) prev.endMin = end;
    else merged.push(segment);
  }
  return merged.filter((s) => s.available.length > 0);
}

/** 인원 수가 아니라 "누가 어떤 상태인지"를 비교합니다. 항상 같은 순서로 담으므로 순서대로 비교하면 됩니다. */
function sameComposition(a: Segment, b: Segment): boolean {
  const same = (x: string[], y: string[]) => x.length === y.length && x.every((id, i) => id === y[i]);
  return same(a.available, b.available) && same(a.maybe, b.maybe);
}

// 불가 적은 순 > 가능 많은 순 > 긴 순
function compareQuality(a: Segment, b: Segment): number {
  return (
    a.unavailable.length - b.unavailable.length ||
    b.available.length - a.available.length ||
    b.endMin - b.startMin - (a.endMin - a.startMin)
  );
}

function compareSegments(a: Segment, b: Segment): number {
  return compareQuality(a, b) || a.startMin - b.startMin;
}

function compareRecommendations(a: Recommendation, b: Recommendation): number {
  return compareQuality(a, b) || compareText(a.date, b.date) || a.startMin - b.startMin;
}

function compareText(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}
