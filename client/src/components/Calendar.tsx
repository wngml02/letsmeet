import { Fragment, type ReactNode, useState } from "react";
import { dayOf, monthOf, toCalendarPages, WEEKDAYS, weekdayOf } from "../lib/date";

interface CalendarProps {
  startDate: string;
  endDate: string;
  /** 처음에 이 날짜가 있는 페이지를 폅니다. */
  initialDate: string;
  /** 날짜 칸 하나를 그리는 함수. 칸의 모양은 화면마다 달라서 달력은 배치만 맡습니다. */
  renderDay: (date: string, label: string) => ReactNode;
}

export function Calendar({ startDate, endDate, initialDate, renderDay }: CalendarProps) {
  const pages = toCalendarPages(startDate, endDate);
  const [index, setIndex] = useState(() =>
    Math.max(
      0,
      pages.findIndex((dates) => dates.includes(initialDate)),
    ),
  );
  const dates = pages[index] ?? [];
  const first = dates[0] ?? startDate;
  const paged = pages.length > 1;

  return (
    <div>
      {paged && (
        <div className="mb-4 flex items-center justify-between">
          <PageButton label="이전 달" path="M9 2 4 7l5 5" disabled={index === 0} onClick={() => setIndex(index - 1)} />
          <p aria-live="polite" className="text-[16px] font-semibold">
            {first.slice(0, 4)}년 {monthOf(first)}월
          </p>
          <PageButton
            label="다음 달"
            path="m5 2 5 5-5 5"
            disabled={index === pages.length - 1}
            onClick={() => setIndex(index + 1)}
          />
        </div>
      )}
      {/* 좁은 화면(360px)에서도 한 칸이 44px이 되도록 간격을 줄이고 양옆으로 조금 넓힙니다. */}
      <div className="grid grid-cols-7 gap-[5px] max-[389px]:-mx-1 max-[389px]:gap-0.5">
        {WEEKDAYS.map((name) => (
          <span key={name} className="text-center text-[12px] leading-5 text-sub">
            {name}
          </span>
        ))}
        {/* 첫 주에서 시작일 앞의 빈 칸 */}
        {Array.from({ length: weekdayOf(first) }, (_, i) => (
          <span key={i} />
        ))}
        {dates.map((date) => (
          <Fragment key={date}>
            {/* 월이 이어지는 달력에서는 1일에만 월을 함께 적습니다. */}
            {renderDay(date, !paged && dayOf(date) === 1 ? `${monthOf(date)}/1` : String(dayOf(date)))}
          </Fragment>
        ))}
      </div>
    </div>
  );
}

interface PageButtonProps {
  label: string;
  path: string;
  disabled: boolean;
  onClick: () => void;
}

function PageButton({ label, path, disabled, onClick }: PageButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="flex size-11 items-center justify-center rounded-[10px] border border-line disabled:opacity-30 focus-visible:outline-2 focus-visible:outline-gold"
    >
      <svg viewBox="0 0 14 14" className="size-3.5" fill="none" stroke="currentColor" strokeWidth={1.5} aria-hidden="true">
        <path d={path} strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </button>
  );
}
