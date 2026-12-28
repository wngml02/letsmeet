import type { Entry, Status } from "../api/meetings";
import { formatDate } from "../lib/date";
import { STATUS_LABEL, STATUSES } from "../lib/status";
import { END_TIMES, formatTime, START_TIMES } from "../lib/time";
import { StatusIcon } from "./StatusIcon";

const BOX =
  "h-11 w-full min-w-0 appearance-none rounded-[10px] border border-line bg-white text-[16px] text-ink focus:border-ok focus:outline-none";

interface DayPanelProps {
  date: string;
  entry: Entry | undefined;
  /** undefined를 넘기면 고르지 않은 날로 되돌립니다. */
  onChange: (entry: Entry | undefined) => void;
}

/** 고른 날짜의 상태, 시간, 한마디를 입력하는 곳. 값은 직접 갖지 않고 바뀔 때마다 부모에게 알립니다. */
export function DayPanel({ date, entry, onChange }: DayPanelProps) {
  function toggleStatus(status: Status) {
    if (entry?.status === status) return onChange(undefined);
    onChange(entry ? { ...entry, status } : { date, status, startMin: null, endMin: null, memo: null });
  }

  return (
    <section aria-label={formatDate(date)}>
      <h2 className="text-[16px] leading-6 font-semibold">{formatDate(date)}</h2>
      <div className="mt-3 grid grid-cols-3 gap-2">
        {STATUSES.map((status) => {
          const active = entry?.status === status;
          return (
            <button
              key={status}
              type="button"
              aria-pressed={active}
              onClick={() => toggleStatus(status)}
              className={`flex h-11 items-center justify-center gap-2 rounded-[10px] border text-[14px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold ${active ? "border-ok bg-ok text-white" : "border-line bg-white"}`}
            >
              <StatusIcon status={status} />
              {STATUS_LABEL[status]}
            </button>
          );
        })}
      </div>

      {!entry && <p className="mt-3 text-[13px] leading-5 text-sub">고른 걸 한 번 더 누르면 지워져요.</p>}

      {entry && entry.status !== "UNAVAILABLE" && (
        <div className="mt-2.5 grid grid-cols-[1fr_20px_1fr] items-center">
          <TimeSelect
            label="시작 시간"
            value={entry.startMin}
            options={START_TIMES}
            onChange={(startMin) => {
              // 끝이 새 시작보다 빠르거나 같아지면 끝을 "제한 없음"으로 되돌립니다.
              const keepsEnd = startMin === null || entry.endMin === null || startMin < entry.endMin;
              onChange({ ...entry, startMin, endMin: keepsEnd ? entry.endMin : null });
            }}
          />
          <span className="text-center text-sub">~</span>
          <TimeSelect
            label="끝 시간"
            value={entry.endMin}
            options={END_TIMES.filter((min) => min > (entry.startMin ?? 0))}
            onChange={(endMin) => onChange({ ...entry, endMin })}
          />
        </div>
      )}

      {entry && (
        <input
          aria-label="한마디"
          placeholder="한마디 (선택)"
          autoComplete="off"
          value={entry.memo ?? ""}
          onChange={(e) => onChange({ ...entry, memo: e.target.value || null })}
          className={`${BOX} mt-2.5 px-3.5 placeholder:text-sub/60`}
        />
      )}
    </section>
  );
}

interface TimeSelectProps {
  label: string;
  value: number | null;
  options: number[];
  onChange: (value: number | null) => void;
}

function TimeSelect({ label, value, options, onChange }: TimeSelectProps) {
  return (
    <select
      aria-label={label}
      value={value ?? ""}
      onChange={(e) => onChange(e.target.value === "" ? null : Number(e.target.value))}
      className={`${BOX} px-2 [text-align-last:center]`}
    >
      <option value="">제한 없음</option>
      {options.map((min) => (
        <option key={min} value={min}>
          {formatTime(min)}
        </option>
      ))}
    </select>
  );
}
