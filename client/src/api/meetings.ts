import { request } from "./client";

export interface CreateMeetingInput {
  name: string;
  startDate: string;
  endDate: string;
}

export interface CreatedMeeting {
  publicId: string;
  shareUrl: string;
  hostUrl: string;
}

export function createMeeting(input: CreateMeetingInput) {
  return request<CreatedMeeting>("POST", "/meetings", input);
}

export interface Meeting {
  publicId: string;
  name: string;
  startDate: string;
  endDate: string;
  confirmed: { date: string; startMin: number } | null;
  participantCount: number;
  /** 이 브라우저로 들어와 있는 참여자. 아직 참여 전이면 null */
  me: { id: string; nickname: string } | null;
  isHost: boolean;
}

export type Status = "AVAILABLE" | "MAYBE" | "UNAVAILABLE";

/** 날짜 하나에 대한 내 응답. 시간이 null이면 제한 없음입니다. */
export interface Entry {
  date: string;
  status: Status;
  startMin: number | null;
  endMin: number | null;
  memo: string | null;
}

export function getMeeting(id: string) {
  return request<Meeting>("GET", `/meetings/${encodeURIComponent(id)}`);
}

/** 처음 쓰는 닉네임이면 참여하고, 이미 있으면 PIN을 확인해 다시 들어갑니다. */
export function joinMeeting(id: string, nickname: string, pin: string) {
  return request<{ me: NonNullable<Meeting["me"]> }>("POST", `/meetings/${id}/participants`, { nickname, pin });
}

export function leaveMeeting(id: string) {
  return request<void>("DELETE", `/meetings/${id}/session`);
}

export function getMyEntries(id: string) {
  return request<{ entries: Entry[] }>("GET", `/meetings/${id}/me/availability`);
}

/** 보낸 목록이 내 응답 전체가 됩니다. 빠진 날짜는 고르지 않은 날이 됩니다. */
export function saveMyEntries(id: string, entries: Entry[]) {
  return request<{ entries: Entry[] }>("PUT", `/meetings/${id}/me/availability`, { entries });
}
