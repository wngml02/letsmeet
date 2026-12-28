import type { Summary } from "../api/meetings";
import { shortDate, WEEKDAYS, weekdayOf } from "../lib/date";
import { rangeText } from "../lib/time";

interface RecommendListProps {
  items: Summary["recommendations"];
  /** 달을 생략할지 정하는 기준 날짜 */
  baseDate: string;
  onSelect: (date: string) => void;
}

export function RecommendList({ items, baseDate, onSelect }: RecommendListProps) {
  return (
    <ol className="divide-y divide-line/60">
      {items.map((item, i) => (
        <li key={item.date}>
          <button
            type="button"
            onClick={() => onSelect(item.date)}
            className="flex min-h-[47px] w-full items-center gap-3 py-2 text-left focus-visible:outline-2 focus-visible:outline-gold"
          >
            <span
              className={`flex size-[22px] shrink-0 items-center justify-center rounded-full text-[12px] font-medium ${i === 0 ? "bg-gold" : "border border-gold"}`}
            >
              {i + 1}
            </span>
            <span className="flex flex-1 flex-wrap items-center justify-between gap-x-2">
              <span className="text-[14px] font-semibold">
                {shortDate(item.date, baseDate)} ({WEEKDAYS[weekdayOf(item.date)]}) {rangeText(item.startMin, item.endMin)}
              </span>
              <span className="text-[13px] text-sub">{countText(item)}</span>
            </span>
          </button>
        </li>
      ))}
    </ol>
  );
}

function countText({ available, maybe, unavailable }: Summary["recommendations"][number]): string {
  return [
    `${available.length}명 가능`,
    maybe.length > 0 && `${maybe.length}명 애매`,
    unavailable.length > 0 && `${unavailable.length}명 불가`,
  ]
    .filter(Boolean)
    .join(", ");
}
