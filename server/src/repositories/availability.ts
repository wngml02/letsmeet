import { getPrisma } from "../db.js";
import type { Prisma } from "../generated/prisma/client.js";

export function findByParticipant(participantId: string) {
  return getPrisma().availability.findMany({ where: { participantId }, orderBy: { date: "asc" } });
}

/**
 * 내 응답 전체를 한 트랜잭션으로 교체합니다. 확정 중이면 아무것도 바꾸지 않고 false를 돌려줍니다.
 * - 약속 행 FOR SHARE: 확인한 뒤 저장이 끝날 때까지 방장의 확정(UPDATE)을 기다리게 합니다.
 * - 참여자 행 FOR UPDATE: 같은 사람이 두 기기에서 동시에 저장해도 차례로 처리합니다.
 */
export function replaceIfOpen(
  meetingId: string,
  participantId: string,
  rows: Omit<Prisma.AvailabilityCreateManyInput, "participantId">[],
): Promise<boolean> {
  return getPrisma().$transaction(async (tx) => {
    const open = await tx.$queryRaw<unknown[]>`
      SELECT id FROM meeting WHERE id = ${meetingId}::uuid AND confirmed_date IS NULL FOR SHARE`;
    if (open.length === 0) return false;

    await tx.$queryRaw`SELECT id FROM participant WHERE id = ${participantId}::uuid FOR UPDATE`;
    await tx.availability.deleteMany({ where: { participantId } });
    await tx.availability.createMany({ data: rows.map((row) => ({ ...row, participantId })) });
    return true;
  });
}
