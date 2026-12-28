import type { Entry, Status } from "../api/meetings";
import { formatDate } from "../lib/date";
import { STATUS_LABEL } from "../lib/status";
import { formatTime, shortRange } from "../lib/time";
import { StatusIcon } from "./StatusIcon";

const COLORS: Record<Status, string> = {
  AVAILABLE: "bg-ok text-white",
  MAYBE: "bg-maybe text-ink",
  UNAVAILABLE: "bg-no text-sub",
};

interface DayCellProps {
  date: string;
  label: string;
  entry: Entry | undefined;
  selected: boolean;
  onSelect: () => void;
}

/** 내 날짜 달력의 한 칸 */
export function DayCell({ date, label, entry, selected, onSelect }: DayCellProps) {
  const color = entry ? COLORS[entry.status] : "bg-white text-ink";
  // 테두리 색 클래스가 둘이면 어느 쪽이 이길지 알 수 없으므로 하나만 고릅니다.
  const ring = selected ? "inset-ring-2 inset-ring-gold" : entry ? "" : "inset-ring-2 inset-ring-line/80";
  const time = entry && entry.status !== "UNAVAILABLE" ? shortRange(entry.startMin, entry.endMin) : [];

  return (
    <button
      type="button"
      aria-pressed={selected}
      aria-label={describe(date, entry)}
      onClick={onSelect}
      className={`flex h-16 min-w-0 flex-col items-center rounded-[10px] pt-[7px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ok ${color} ${ring}`}
    >
      <span className="mb-1 text-[13px] leading-4 font-medium">{label}</span>
      {entry && <StatusIcon status={entry.status} />}
      <span
        className={`mt-0.5 whitespace-nowrap ${timeSize(time)}`}
      >
        {time.map((line) => (
          <span key={line} className="block">
            {line}
          </span>
        ))}
      </span>
    </button>
  );
}

/** 좁은 칸을 넘지 않게, 글자가 많을수록 작게 씁니다. */
function timeSize(lines: string[]): string {
  if (lines.length > 1) return "text-[10px] leading-[10px]";
  return (lines[0]?.length ?? 0) > 5 ? "text-[10.5px] leading-4 tracking-tight" : "text-[12px] leading-4 tracking-tight";
}

/** 화면을 읽어 주는 기기를 위한 설명. 기호와 줄임말 대신 문장으로 읽힙니다. */
function describe(date: string, entry: Entry | undefined): string {
  if (!entry) return `${formatDate(date)}, 아직 고르지 않음`;
  const parts = [formatDate(date), STATUS_LABEL[entry.status]];
  if (entry.status !== "UNAVAILABLE") {
    if (entry.startMin !== null) parts.push(`${formatTime(entry.startMin)}부터`);
    if (entry.endMin !== null) parts.push(`${formatTime(entry.endMin)}까지`);
  }
  return parts.join(", ");
}
