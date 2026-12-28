import { fromDbDate, toDbDate } from "../domain/date.js";
import { buildIcs } from "../domain/ics.js";
import { randomToken, safeEqual, sha256 } from "../lib/crypto.js";
import { AppError } from "../lib/errors.js";
import * as meetings from "../repositories/meeting.js";
import * as participants from "../repositories/participant.js";
import type { ConfirmInput, CreateMeetingInput } from "../schemas/meeting.js";
import { limitCreate } from "./rate-limit.js";

type Meeting = NonNullable<Awaited<ReturnType<typeof meetings.findMeeting>>>;

/** 형식부터 틀린 ID는 DB까지 가지 않게 합니다. */
export function isPublicId(id: string): boolean {
  return /^[\w-]{22}$/.test(id);
}

export async function getMeetingOrThrow(publicId: string): Promise<Meeting> {
  return (await meetings.findMeeting(publicId)) ?? throwNotFound();
}

export function throwNotFound(): never {
  throw new AppError(404, "NOT_FOUND", "약속을 찾을 수 없어요.");
}

/** 방장 토큰의 원래 값은 이 응답에서만 나가고 DB에는 해시만 남습니다. */
export async function createMeeting(input: CreateMeetingInput, ip: string, origin: string) {
  await limitCreate(ip);
  const publicId = randomToken(16);
  const hostToken = randomToken(32);
  await meetings.createMeeting({
    publicId,
    name: input.name,
    startDate: toDbDate(input.startDate),
    endDate: toDbDate(input.endDate),
    hostTokenHash: sha256(hostToken),
  });
  const shareUrl = `${origin}/m/${publicId}`;
  return { publicId, shareUrl, hostUrl: `${shareUrl}/host#${hostToken}` };
}

export async function getMeeting(publicId: string, participantId: string | null, isHost: boolean) {
  const meeting = await getMeetingOrThrow(publicId);
  const [participantCount, me] = await Promise.all([
    participants.countParticipants(meeting.id),
    participantId ? participants.findInMeeting(participantId, meeting.id) : null,
  ]);
  return {
    ...describeMeeting(meeting),
    participantCount,
    me: me && { id: me.id, nickname: me.nickname },
    isHost,
  };
}

export function describeMeeting(meeting: Meeting) {
  return {
    publicId: meeting.publicId,
    name: meeting.name,
    startDate: fromDbDate(meeting.startDate),
    endDate: fromDbDate(meeting.endDate),
    confirmed: getConfirmed(meeting),
  };
}

function getConfirmed(meeting: Meeting) {
  if (meeting.confirmedDate === null || meeting.confirmedStartMin === null) return null;
  return { date: fromDbDate(meeting.confirmedDate), startMin: meeting.confirmedStartMin };
}

export async function verifyHostToken(publicId: string, token: string): Promise<void> {
  const meeting = await getMeetingOrThrow(publicId);
  if (!safeEqual(sha256(token), meeting.hostTokenHash)) {
    throw new AppError(403, "FORBIDDEN", "관리 링크가 올바르지 않아요.");
  }
}

export async function confirm(publicId: string, input: ConfirmInput) {
  const meeting = await getMeetingOrThrow(publicId);
  if (input.date < fromDbDate(meeting.startDate) || input.date > fromDbDate(meeting.endDate)) {
    throw new AppError(400, "VALIDATION_ERROR", "후보 기간 안의 날짜를 골라 주세요.");
  }
  if (!(await meetings.confirmIfOpen(meeting.id, toDbDate(input.date), input.startMin))) {
    throw new AppError(409, "ALREADY_CONFIRMED", "이미 정해진 약속이에요. 먼저 확정을 취소해 주세요.");
  }
  return { confirmed: { date: input.date, startMin: input.startMin } };
}

export async function cancelConfirm(publicId: string): Promise<void> {
  const meeting = await getMeetingOrThrow(publicId);
  await meetings.clearConfirmation(meeting.id);
}

export async function getCalendar(publicId: string, origin: string): Promise<string> {
  const meeting = await getMeetingOrThrow(publicId);
  const confirmed = getConfirmed(meeting);
  if (!confirmed) throw new AppError(404, "NOT_FOUND", "아직 날짜가 정해지지 않았어요.");
  return buildIcs({
    uid: `${publicId}@letsmeet`,
    title: meeting.name,
    ...confirmed,
    url: `${origin}/m/${publicId}`,
    createdAt: new Date(),
  });
}
