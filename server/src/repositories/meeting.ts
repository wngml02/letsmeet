import { getPrisma } from "../db.js";
import type { Prisma } from "../generated/prisma/client.js";

export function createMeeting(data: Prisma.MeetingCreateInput) {
  return getPrisma().meeting.create({ data });
}

export function findMeeting(publicId: string) {
  return getPrisma().meeting.findUnique({ where: { publicId } });
}

/** 참여자와 응답까지 한 번에 가져옵니다. 관계마다 쿼리 1번이라 참여자가 늘어도 쿼리 수는 같습니다. */
export function findMeetingWithResponses(publicId: string) {
  return getPrisma().meeting.findUnique({
    where: { publicId },
    include: {
      participants: {
        orderBy: [{ createdAt: "asc" }, { id: "asc" }],
        include: { availabilities: { orderBy: { date: "asc" } } },
      },
    },
  });
}

/** 아직 확정되지 않았을 때만 바꿉니다. 동시에 두 번 확정해도 한쪽만 true입니다. */
export async function confirmIfOpen(id: string, date: Date, startMin: number): Promise<boolean> {
  const { count } = await getPrisma().meeting.updateMany({
    where: { id, confirmedDate: null },
    data: { confirmedDate: date, confirmedStartMin: startMin },
  });
  return count === 1;
}

export async function clearConfirmation(id: string): Promise<void> {
  await getPrisma().meeting.update({
    where: { id },
    data: { confirmedDate: null, confirmedStartMin: null },
  });
}
