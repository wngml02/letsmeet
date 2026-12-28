import { CONTROL_BOX } from "../lib/styles";
import { formatTime } from "../lib/time";

interface TimeSelectProps {
  label: string;
  value: number | null;
  options: number[];
  /** false면 "제한 없음"을 고를 수 없습니다. */
  optional?: boolean;
  onChange: (value: number | null) => void;
}

export function TimeSelect({ label, value, options, optional = true, onChange }: TimeSelectProps) {
  return (
    <select
      aria-label={label}
      value={value ?? ""}
      onChange={(e) => onChange(e.target.value === "" ? null : Number(e.target.value))}
      className={`${CONTROL_BOX} px-2 [text-align-last:center]`}
    >
      {optional && <option value="">제한 없음</option>}
      {options.map((min) => (
        <option key={min} value={min}>
          {formatTime(min)}
        </option>
      ))}
    </select>
  );
}
