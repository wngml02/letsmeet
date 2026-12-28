import { getPrisma } from "../db.js";
import { Prisma } from "../generated/prisma/client.js";

export function countParticipants(meetingId: string) {
  return getPrisma().participant.count({ where: { meetingId } });
}

export function findByNickname(meetingId: string, nickname: string) {
  return getPrisma().participant.findUnique({ where: { meetingId_nickname: { meetingId, nickname } } });
}

export function findInMeeting(id: string, meetingId: string) {
  return getPrisma().participant.findFirst({ where: { id, meetingId } });
}

/** 같은 닉네임이 동시에 먼저 만들어졌으면 null을 돌려줍니다. */
export async function createIfAbsent(meetingId: string, nickname: string, pinHash: string) {
  try {
    return await getPrisma().participant.create({ data: { meetingId, nickname, pinHash } });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") return null;
    throw err;
  }
}
