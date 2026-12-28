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
