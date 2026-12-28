import { getPrisma } from "../db.js";

/** 쿼리 하나로 세므로 여러 함수 인스턴스가 동시에 호출해도 빠지는 횟수가 없습니다. */
export async function increment(key: string, windowStart: Date, expiresAt: Date): Promise<number> {
  const rows = await getPrisma().$queryRaw<{ count: number }[]>`
    INSERT INTO rate_limit (key, window_start, count, expires_at)
    VALUES (${key}, ${windowStart}, 1, ${expiresAt})
    ON CONFLICT (key, window_start) DO UPDATE SET count = rate_limit.count + 1
    RETURNING count`;
  return rows[0]!.count;
}

export async function reset(keys: string[]): Promise<void> {
  await getPrisma().rateLimit.deleteMany({ where: { key: { in: keys } } });
}

export async function deleteExpired(now: Date): Promise<void> {
  await getPrisma().rateLimit.deleteMany({ where: { expiresAt: { lt: now } } });
}
