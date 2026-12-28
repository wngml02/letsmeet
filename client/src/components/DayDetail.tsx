import type { DaySummary, Participant } from "../api/meetings";
import { formatDate } from "../lib/date";
import { speakRange } from "../lib/time";
import { TimeBars } from "./TimeBars";

interface DayDetailProps {
  date: string;
  /** 이 날짜에 답한 사람이 없으면 undefined */
  day: DaySummary | undefined;
  participants: Participant[];
}

/** 고른 날짜의 겹치는 시간, 사람별 막대, 한마디 */
export function DayDetail({ date, day, participants }: DayDetailProps) {
  const nameOf = (id: string) => participants.find((p) => p.id === id)?.nickname ?? "";
  const bars = day?.responses.filter((r) => r.status !== "UNAVAILABLE") ?? [];

  return (
    <section aria-label={formatDate(date)}>
      <h2 className="text-[16px] leading-6 font-semibold">{formatDate(date)}</h2>
      <p className="mt-1 text-[13px] leading-5 text-sub">{describeDay(day)}</p>

      {bars.length > 0 && (
        <div className="mt-4">
          <TimeBars responses={bars} best={day?.best ?? null} nameOf={nameOf} />
          {bars.some((r) => r.status === "MAYBE") && (
            <p className="mt-2 text-[12px] leading-5 text-sub">속이 빈 막대는 애매한 시간이에요.</p>
          )}
        </div>
      )}

      <ul className="mt-3 text-[13px] leading-[21px]">
        {buildNotes(day, participants).map(({ id, text }) => (
          <li key={id} className="[overflow-wrap:anywhere]">
            <span className="font-semibold">{nameOf(id)}</span> {text}
          </li>
        ))}
      </ul>
    </section>
  );
}

function describeDay(day: DaySummary | undefined): string {
  if (!day) return "아직 이 날을 고른 사람이 없어요.";
  if (!day.best) return "되는 사람이 없어요.";
  const { startMin, endMin, available, maybe } = day.best;
  const when = speakRange(startMin, endMin);
  if (available.length === day.responses.length && day.unselected.length === 0 && available.length > 1) {
    return `${when} 답한 ${available.length}명 모두 돼요.`;
  }
  return `${when} ${available.length}명이 돼요.${maybe.length > 0 ? ` ${maybe.length}명은 애매해요.` : ""}`;
}

/** 막대만으로 알 수 없는 것들: 한마디, 안 되는 사람, 고르지 않은 사람, 답이 없는 사람 */
function buildNotes(day: DaySummary | undefined, participants: Participant[]) {
  const notes = (day?.responses ?? []).flatMap((r) => {
    const text = [r.status === "UNAVAILABLE" && "안 돼요.", r.memo].filter(Boolean).join(" ");
    return text ? [{ id: r.participantId, text }] : [];
  });
  const unselected = (day?.unselected ?? []).map((id) => ({ id, text: "이 날은 고르지 않았어요" }));
  const noAnswer = participants.filter((p) => !p.responded).map((p) => ({ id: p.id, text: "아직 답이 없어요" }));
  return [...notes, ...unselected, ...noAnswer];
}
