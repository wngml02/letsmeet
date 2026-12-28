import { formatDate } from "../lib/date";
import { Sparkle } from "./deco/Sparkle";

/** 인원이 많을수록 진한 녹색 (0명 + 4단계) */
const LEVELS = ["bg-no", "bg-[#e5ede8]", "bg-[#c9dad1]", "bg-[#9dbfae]", "bg-ok text-white"];

interface CountCellProps {
  date: string;
  label: string;
  count: number;
  /** 이 약속에서 가장 많이 모이는 날의 인원. 색의 진하기를 정하는 기준입니다. */
  max: number;
  /** 추천 1위 날짜 */
  best: boolean;
  selected: boolean;
  onSelect: () => void;
}

/** 모두의 날짜 달력의 한 칸. 숫자는 동시에 되는 최대 인원입니다. */
export function CountCell({ date, label, count, max, best, selected, onSelect }: CountCellProps) {
  const color = best ? "bg-gold" : LEVELS[count === 0 ? 0 : Math.ceil((count / max) * 4)];
  return (
    <button
      type="button"
      aria-pressed={selected}
      aria-label={`${formatDate(date)}, ${count}명 가능${best ? ", 추천 1위" : ""}`}
      onClick={onSelect}
      className={`relative flex h-[54px] min-w-0 flex-col items-center rounded-[10px] pt-1.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ok ${color} ${selected ? "inset-ring-2 inset-ring-gold" : ""}`}
    >
      <span className="text-[12px] leading-4">{label}</span>
      <span className="text-[19px] leading-6 font-semibold">{count}</span>
      {best && (
        <svg viewBox="-9 -9 18 18" className="absolute -top-1.5 -right-1.5 size-[18px]" aria-hidden="true">
          <Sparkle x={0} y={0} size={9} color="#a8322a" />
        </svg>
      )}
    </button>
  );
}
