import type { Summary } from "../api/meetings";

export interface Attendance {
  coming: string[];
  maybe: string[];
  absent: string[];
  /** 약속에 답하지 않았거나 이 날짜를 고르지 않은 사람 */
  noAnswer: string[];
}

/** 확정된 날짜와 시작 시간에 누가 오는지 닉네임으로 나눕니다. */
export function getAttendance(summary: Summary, date: string, startMin: number): Attendance {
  const result: Attendance = { coming: [], maybe: [], absent: [], noAnswer: [] };
  const responses = summary.days.find((day) => day.date === date)?.responses ?? [];

  for (const { id, nickname } of summary.participants) {
    const r = responses.find((response) => response.participantId === id);
    if (!r) result.noAnswer.push(nickname);
    else if (r.status === "UNAVAILABLE" || startMin < (r.startMin ?? 0) || startMin >= (r.endMin ?? 1440)) {
      result.absent.push(nickname);
    } else if (r.status === "MAYBE") result.maybe.push(nickname);
    else result.coming.push(nickname);
  }
  return result;
}
