import type { DaySummary, Segment } from "../api/meetings";
import { clock, rangeText, speakRange } from "../lib/time";

const DAY_END = 1440;
const NOON = 720;

interface TimeBarsProps {
  /** 가능하거나 애매한 사람의 응답 */
  responses: DaySummary["responses"];
  best: Segment | null;
  nameOf: (participantId: string) => string;
}

/** 사람마다 되는 시간을 가로 막대로 그리고, 겹치는 구간을 노란 배경으로 칠합니다. */
export function TimeBars({ responses, best, nameOf }: TimeBarsProps) {
  const axisStart = findAxisStart(responses);
  /** 시간을 가로 위치(%)로 바꿉니다. 축보다 이른 시간은 왼쪽 끝에 붙입니다. */
  const toX = (min: number) => (Math.max(0, min - axisStart) / (DAY_END - axisStart)) * 100;
  const nameWidth = responses.some((r) => nameOf(r.participantId).length > 3) ? 76 : 44;

  return (
    <div className="relative pb-2.5">
      <div className="absolute inset-y-0 right-0" style={{ left: nameWidth }} aria-hidden="true">
        <AxisLabels axisStart={axisStart} best={best} toX={toX} />
      </div>
      <ul className="relative pt-6">
        {responses.map((r) => {
          const start = r.startMin ?? 0;
          const end = r.endMin ?? DAY_END;
          const maybe = r.status === "MAYBE";
          return (
            <li key={r.participantId} className="flex h-[25px] items-center">
              <span className="shrink-0 truncate pr-2 text-[13px]" style={{ width: nameWidth }}>
                {nameOf(r.participantId)}
              </span>
              <span className="sr-only">
                {speakRange(start, end)} {maybe ? "애매" : "가능"}
              </span>
              <span className="relative h-2 flex-1">
                <span
                  className={`absolute inset-y-0 rounded-full ${maybe ? "bg-white inset-ring-[1.5px] inset-ring-gold" : "bg-ok"}`}
                  style={{ left: `${toX(start)}%`, right: `${100 - toX(end)}%` }}
                />
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/**
 * 보통 약속은 낮 이후라 12시부터 그립니다.
 * 더 이른 시간을 적은 사람이 있으면 그 시간이 보이도록 축을 앞당깁니다.
 */
function findAxisStart(responses: DaySummary["responses"]): number {
  const earliest = responses.flatMap((r) => [
    ...(r.startMin === null ? [] : [r.startMin]),
    ...(r.endMin === null ? [] : [r.endMin - 120]), // 끝만 적은 막대도 두 시간은 보이게 합니다.
  ]);
  return Math.max(0, Math.floor(Math.min(NOON, ...earliest) / 60) * 60);
}

interface AxisLabelsProps {
  axisStart: number;
  best: Segment | null;
  toX: (min: number) => number;
}

function AxisLabels({ axisStart, best, toX }: AxisLabelsProps) {
  const left = best ? toX(best.startMin) : 0;
  const right = best ? toX(best.endMin) : 0;
  const hasStart = best !== null && best.startMin > 0;
  const hasEnd = best !== null && best.endMin < DAY_END;
  // 구간이 좁으면 양 끝에 따로 적을 자리가 없어 "18~20시"처럼 하나로 적습니다.
  const narrow = right - left < 30;
  const axisHidden = left < 18 && (hasStart || (narrow && hasEnd));

  return (
    <div className="relative h-full text-[12px] leading-[22px] whitespace-nowrap">
      {best && (
        <div
          className="absolute inset-y-0 rounded-[6px] bg-overlap"
          style={{ left: `${left}%`, right: `${100 - right}%` }}
        />
      )}
      {!axisHidden && <span className="absolute left-0 text-sub">{axisStart / 60}시</span>}
      {best && narrow && (hasStart || hasEnd) && (
        <span className="absolute" style={left > 60 ? { right: `${100 - right}%` } : { left: `${left}%` }}>
          {rangeText(best.startMin, best.endMin)}
        </span>
      )}
      {best && !narrow && hasStart && (
        <span className="absolute pl-1.5" style={{ left: `${left}%` }}>
          {clock(best.startMin)}
        </span>
      )}
      {best && !narrow && hasEnd && (
        <span className="absolute pr-1.5" style={{ right: `${100 - right}%` }}>
          {clock(best.endMin)}
        </span>
      )}
    </div>
  );
}
