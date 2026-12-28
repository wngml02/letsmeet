import { fromDbDate, toDbDate } from "../domain/date.js";
import { hashPin, verifyPin } from "../lib/crypto.js";
import { AppError } from "../lib/errors.js";
import * as availabilities from "../repositories/availability.js";
import * as participants from "../repositories/participant.js";
import type { AvailabilityEntry, JoinInput } from "../schemas/meeting.js";
import { getMeetingOrThrow } from "./meeting.js";
import { limitJoin, limitPin, resetPin } from "./rate-limit.js";

/** 새 닉네임이면 참여자를 만들고, 이미 있으면 PIN을 확인합니다. */
export async function join(publicId: string, { nickname, pin }: JoinInput, ip: string) {
  await limitJoin(ip, publicId);
  const meeting = await getMeetingOrThrow(publicId);

  let existing = await participants.findByNickname(meeting.id, nickname);
  if (!existing) {
    const created = await participants.createIfAbsent(meeting.id, nickname, await hashPin(pin));
    if (created) return { created: true, me: { id: created.id, nickname } };
    // 같은 닉네임이 동시에 먼저 들어온 경우: 기존 참여자로 보고 PIN을 확인합니다.
    existing = await participants.findByNickname(meeting.id, nickname);
    if (!existing) throw new Error("닉네임이 중복이라고 했지만 참여자를 찾을 수 없습니다");
  }

  await limitPin(existing.id);
  if (!(await verifyPin(pin, existing.pinHash))) {
    throw new AppError(401, "UNAUTHORIZED", "이미 있는 닉네임이에요. PIN을 확인해 주세요.");
  }
  await resetPin(existing.id);
  return { created: false, me: { id: existing.id, nickname } };
}

export async function getMyAvailability(publicId: string, participantId: string | null) {
  const { participant } = await requireParticipant(publicId, participantId);
  const rows = await availabilities.findByParticipant(participant.id);
  return {
    entries: rows.map(({ date, status, startMin, endMin, memo }) => ({
      date: fromDbDate(date),
      status,
      startMin,
      endMin,
      memo,
    })),
  };
}

/** 보낸 목록이 곧 내 응답 전체입니다. 빠진 날짜는 미선택이 됩니다. */
export async function saveMyAvailability(
  publicId: string,
  participantId: string | null,
  entries: AvailabilityEntry[],
) {
  const { meeting, participant } = await requireParticipant(publicId, participantId);
  const start = fromDbDate(meeting.startDate);
  const end = fromDbDate(meeting.endDate);
  if (entries.some((e) => e.date < start || e.date > end)) {
    throw new AppError(400, "VALIDATION_ERROR", "후보 기간 밖의 날짜가 있어요.");
  }

  const rows = entries.map((e) => ({ ...e, date: toDbDate(e.date) }));
  if (!(await availabilities.replaceIfOpen(meeting.id, participant.id, rows))) {
    throw new AppError(409, "MEETING_CONFIRMED", "날짜가 정해져서 지금은 바꿀 수 없어요.");
  }
  return { entries: entries.toSorted((a, b) => (a.date < b.date ? -1 : 1)) };
}

async function requireParticipant(publicId: string, participantId: string | null) {
  const meeting = await getMeetingOrThrow(publicId);
  const participant = participantId ? await participants.findInMeeting(participantId, meeting.id) : null;
  if (!participant) throw new AppError(401, "UNAUTHORIZED", "닉네임과 PIN으로 먼저 들어와 주세요.");
  return { meeting, participant };
}
