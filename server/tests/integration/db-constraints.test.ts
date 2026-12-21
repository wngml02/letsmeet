import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { getPrisma } from "../../src/db.js";

// 마이그레이션에 직접 작성한 CHECK 제약이 실제로 동작하는지 확인합니다.
// 서비스 코드를 거치지 않고 Prisma로 바로 넣어서, DB가 마지막 방어선 역할을 하는지 봅니다.
const prisma = getPrisma();

const d = (s: string) => new Date(`${s}T00:00:00.000Z`);

async function createMeeting(overrides: Partial<{ startDate: Date; endDate: Date }> = {}) {
  return prisma.meeting.create({
    data: {
      publicId: crypto.randomUUID().slice(0, 22),
      name: "테스트",
      startDate: overrides.startDate ?? d("2026-12-22"),
      endDate: overrides.endDate ?? d("2027-01-09"),
      hostTokenHash: "0".repeat(64),
    },
  });
}

async function createParticipant() {
  const meeting = await createMeeting();
  return prisma.participant.create({ data: { meetingId: meeting.id, nickname: "민지", pinHash: "x" } });
}

beforeEach(async () => {
  await prisma.meeting.deleteMany();
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe("meeting 제약", () => {
  it("종료일이 시작일보다 빠르면 거부한다", async () => {
    await expect(createMeeting({ startDate: d("2026-12-31"), endDate: d("2026-12-30") })).rejects.toThrow();
  });

  it("확정 날짜만 있고 시간이 없으면 거부한다", async () => {
    const m = await createMeeting();
    await expect(
      prisma.meeting.update({ where: { id: m.id }, data: { confirmedDate: d("2026-12-27") } }),
    ).rejects.toThrow();
  });

  it("확정 날짜가 후보 기간 밖이면 거부한다", async () => {
    const m = await createMeeting();
    await expect(
      prisma.meeting.update({
        where: { id: m.id },
        data: { confirmedDate: d("2027-02-01"), confirmedStartMin: 1080 },
      }),
    ).rejects.toThrow();
  });

  it("올바른 확정 정보는 저장된다", async () => {
    const m = await createMeeting();
    const updated = await prisma.meeting.update({
      where: { id: m.id },
      data: { confirmedDate: d("2026-12-27"), confirmedStartMin: 1080 },
    });
    expect(updated.confirmedStartMin).toBe(1080);
  });
});

describe("availability 제약", () => {
  const base = { date: d("2026-12-27"), status: "AVAILABLE" as const };

  it("시간 없이(제한 없음) 저장된다", async () => {
    const p = await createParticipant();
    await expect(prisma.availability.create({ data: { ...base, participantId: p.id } })).resolves.toBeDefined();
  });

  it("끝이 1440(24:00)인 구간은 저장된다", async () => {
    const p = await createParticipant();
    await expect(
      prisma.availability.create({ data: { ...base, participantId: p.id, startMin: 1080, endMin: 1440 } }),
    ).resolves.toBeDefined();
  });

  it.each([
    ["끝이 시작과 같음", 1080, 1080],
    ["자정을 넘김(22시~2시)", 1320, 120],
    ["30분 단위가 아님", 1085, 1200],
    ["범위를 벗어남", 0, 1470],
  ])("%s → 거부", async (_label, startMin, endMin) => {
    const p = await createParticipant();
    await expect(
      prisma.availability.create({ data: { ...base, participantId: p.id, startMin, endMin } }),
    ).rejects.toThrow();
  });

  it("불가에 시간을 저장하면 거부한다", async () => {
    const p = await createParticipant();
    await expect(
      prisma.availability.create({
        data: { ...base, status: "UNAVAILABLE", participantId: p.id, startMin: 600 },
      }),
    ).rejects.toThrow();
  });

  it("같은 참여자가 같은 날짜에 두 번 응답하면 거부한다", async () => {
    const p = await createParticipant();
    await prisma.availability.create({ data: { ...base, participantId: p.id } });
    await expect(prisma.availability.create({ data: { ...base, participantId: p.id } })).rejects.toThrow();
  });
});

describe("participant 제약", () => {
  it("같은 약속에 같은 닉네임은 거부한다", async () => {
    const m = await createMeeting();
    await prisma.participant.create({ data: { meetingId: m.id, nickname: "민지", pinHash: "x" } });
    await expect(
      prisma.participant.create({ data: { meetingId: m.id, nickname: "민지", pinHash: "y" } }),
    ).rejects.toThrow();
  });
});
