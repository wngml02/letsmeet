import type { Status } from "../api/meetings";

const SHAPES: Record<Status, string> = {
  AVAILABLE: "M6 1.2a4.8 4.8 0 1 0 0 9.6a4.8 4.8 0 1 0 0-9.6Z",
  MAYBE: "M6 1.6 11 10.4H1Z",
  UNAVAILABLE: "M1.8 1.8 10.2 10.2M10.2 1.8 1.8 10.2",
};

/** ○ △ ✕. 색은 부모의 글자색을 따릅니다. */
export function StatusIcon({ status }: { status: Status }) {
  return (
    <svg viewBox="0 0 12 12" className="size-3 shrink-0" aria-hidden="true">
      <path
        d={SHAPES[status]}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.5}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
