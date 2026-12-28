import { fromDbDate } from "../domain/date.js";
import { analyzeDays, recommend } from "../domain/recommend.js";
import * as meetings from "../repositories/meeting.js";
import { describeMeeting, throwNotFound } from "./meeting.js";

/** 모두의 날짜. 한마디(memo)는 보여 주기만 하고 계산에는 쓰지 않습니다. */
export async function getSummary(publicId: string) {
  const meeting = (await meetings.findMeetingWithResponses(publicId)) ?? throwNotFound();

  const responses = meeting.participants.flatMap((p) =>
    p.availabilities.map((a) => ({
      participantId: p.id,
      date: fromDbDate(a.date),
      status: a.status,
      startMin: a.startMin,
      endMin: a.endMin,
      memo: a.memo,
    })),
  );
  const responded = meeting.participants.filter((p) => p.availabilities.length > 0);
  const days = analyzeDays(responses);

  return {
    meeting: describeMeeting(meeting),
    participants: meeting.participants.map((p) => ({
      id: p.id,
      nickname: p.nickname,
      responded: p.availabilities.length > 0,
    })),
    respondedCount: responded.length,
    days: days.map((day) => {
      const list = responses.filter((r) => r.date === day.date);
      const answered = new Set(list.map((r) => r.participantId));
      return {
        ...day,
        responses: list.map(({ date: _date, ...rest }) => rest),
        // 약속에는 응답했지만 이 날짜는 고르지 않은 사람
        unselected: responded.filter((p) => !answered.has(p.id)).map((p) => p.id),
      };
    }),
    recommendations: recommend(days),
  };
}
