import { z } from "zod";

const EnvSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  // 앱 실행용 풀링 주소. 마이그레이션용 직접 주소(DATABASE_URL_UNPOOLED)는 prisma.config.ts만 읽습니다.
  DATABASE_URL: z.string().min(1, "DATABASE_URL이 필요합니다"),
  // 세션 쿠키 서명 등에 쓰는 비밀 값. 32자 이상의 랜덤 문자열.
  SESSION_SECRET: z.string().min(32, "SESSION_SECRET은 32자 이상이어야 합니다"),
  // Vercel이 자동으로 넣는 값. 있으면 쿠키의 Secure를 항상 켭니다.
  VERCEL: z.string().optional(),
});

export type Env = z.infer<typeof EnvSchema>;

let cached: Env | undefined;

/** 처음 호출될 때 환경 변수를 검증합니다. 잘못되면 어떤 값이 문제인지 바로 알 수 있게 실패합니다. */
export function getEnv(): Env {
  if (cached) return cached;
  const parsed = EnvSchema.safeParse(process.env);
  if (!parsed.success) {
    const issues = parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join(", ");
    throw new Error(`환경 변수 오류 - ${issues}`);
  }
  cached = parsed.data;
  return cached;
}
