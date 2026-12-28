import "dotenv/config";
import { getPrisma } from "../src/db.js";
import { toDbDate } from "../src/domain/date.js";
import type { Status } from "../src/domain/recommend.js";
import { hashPin, randomToken, sha256 } from "../src/lib/crypto.js";

/**
 * 바로 둘러볼 수 있는 예시 약속 2개(고르는 중, 확정됨)를 만듭니다.
 * 예시는 누구나 봐도 되므로 공개 ID를 고정합니다. 다시 실행하면 이 두 약속만 처음 상태로 돌아갑니다.
 */
const OPEN_ID = "demo-letsmeet-choosing";
const CONFIRMED_ID = "demo-letsmeet-confirm1";

type Answer = [status: Status, startMin?: number | null, endMin?: number | null, memo?: string];

const NAMES = ["민지", "서준", "하은", "지호", "유나"];
const MAIN_DATES: Record<string, Answer[]> = {
  "2026-12-27": [
    ["AVAILABLE", 720],
    ["AVAILABLE", 1020],
    ["AVAILABLE", 1080, null, "조금 늦을 수도 있어!"],
    ["AVAILABLE", null, 1320],
    ["AVAILABLE", 960],
  ],
  "2026-12-30": [
    ["AVAILABLE", 1140, 1380],
    ["AVAILABLE", 1140, 1380],
    ["MAYBE", 1140],
    ["AVAILABLE", 1140, 1380],
    ["AVAILABLE", 1140, 1380],
  ],
  "2027-01-02": [
    ["AVAILABLE", 720, 900],
    ["AVAILABLE", 720, 900],
    ["MAYBE", null, 900],
    ["AVAILABLE", 720, 900],
    ["MAYBE", 720, 900],
  ],
};

/** 나머지 날짜에 종일 되는 사람. 나머지는 불가입니다. */
const OTHER_DATES: Record<string, string[]> = {
  "2026-12-22": ["민지"],
  "2026-12-23": ["민지", "서준"],
  "2026-12-24": [],
  "2026-12-25": ["유나"],
  "2026-12-26": ["민지", "서준", "지호", "유나"],
  "2026-12-28": ["지호"],
  "2026-12-29": ["민지", "지호", "유나"],
  "2026-12-31": ["서준"],
  "2027-01-01": ["지호"],
  "2027-01-03": ["민지", "서준", "하은", "지호"],
  "2027-01-04": ["유나"],
  "2027-01-05": ["서준", "지호"],
  "2027-01-06": ["민지", "유나"],
  "2027-01-07": ["서준"],
  "2027-01-08": ["민지", "하은", "유나"],
  "2027-01-09": ["서준", "하은", "지호"],
};

function answersOf(name: string, index: number) {
  const main = Object.entries(MAIN_DATES).map(([date, answers]) => ({ date, answer: answers[index]! }));
  const others = Object.entries(OTHER_DATES).map(([date, names]) => ({
    date,
    answer: [names.includes(name) ? "AVAILABLE" : "UNAVAILABLE"] as Answer,
  }));
  return [...main, ...others].map(({ date, answer: [status, startMin = null, endMin = null, memo = null] }) => ({
    date: toDbDate(date),
    status,
    startMin,
    endMin,
    memo,
  }));
}

async function seedMeeting(publicId: string, confirmed: boolean): Promise<string> {
  const prisma = getPrisma();
  const hostToken = randomToken(32);
  // 예시 참여자로 들어와 고칠 수 없도록 PIN은 아무도 모르는 랜덤 값으로 둡니다.
  const pinHashes = await Promise.all([...NAMES, "도윤"].map(() => hashPin(randomToken(16))));

  await prisma.$transaction([
    prisma.meeting.deleteMany({ where: { publicId } }),
    prisma.meeting.create({
      data: {
        publicId,
        name: "고등학교 친구들 송년회",
        startDate: toDbDate("2026-12-22"),
        endDate: toDbDate("2027-01-09"),
        confirmedDate: confirmed ? toDbDate("2026-12-27") : null,
        confirmedStartMin: confirmed ? 1080 : null,
        hostTokenHash: sha256(hostToken),
        participants: {
          create: [...NAMES, "도윤"].map((nickname, i) => ({
            nickname,
            pinHash: pinHashes[i]!,
            createdAt: new Date(Date.UTC(2026, 11, 20, 0, i)), // 화면에 나오는 순서를 고정합니다.
            availabilities: { create: nickname === "도윤" ? [] : answersOf(nickname, i) },
          })),
        },
      },
    }),
  ]);
  return hostToken;
}

const openToken = await seedMeeting(OPEN_ID, false);
await seedMeeting(CONFIRMED_ID, true);
await getPrisma().$disconnect();

console.log("예시 약속을 만들었습니다.");
console.log(`  고르는 중: /m/${OPEN_ID}/all`);
console.log(`  확정됨:    /m/${CONFIRMED_ID}`);
console.log(`  방장 진입: /m/${OPEN_ID}/host#${openToken}`);
