// Vercel 빌드 명령 (vercel.json의 buildCommand).
// 1) prisma generate: 모든 빌드에서 실행 (생성된 클라이언트는 커밋하지 않음)
// 2) prisma migrate deploy: 운영 배포에서만 실행. 미리보기는 운영 DB에 접근하지 않음
// 3) 클라이언트 빌드
import { execSync } from "node:child_process";

const run = (cmd) => execSync(cmd, { stdio: "inherit" });
const vercelEnv = process.env.VERCEL_ENV ?? "development";

console.log(`[vercel-build] VERCEL_ENV=${vercelEnv}`);

run("npm run db:generate -w server");

if (vercelEnv === "production") {
  if (!process.env.DATABASE_URL_UNPOOLED) {
    throw new Error("[vercel-build] 운영 배포에는 DATABASE_URL_UNPOOLED가 필요합니다.");
  }
  run("npm run db:deploy -w server");
} else {
  console.log("[vercel-build] 운영 배포가 아니므로 migrate deploy를 건너뜁니다.");
}

run("npm run build -w client");
