import { execSync } from "node:child_process";
import { testDatabaseUrl } from "./test-db.js";

// 테스트 시작 전에 테스트 DB를 최신 마이그레이션 상태로 맞춥니다.
// 운영과 같은 `migrate deploy`를 써서 마이그레이션 SQL(CHECK 제약 포함)도 함께 검증합니다.
export default function setup(): void {
  execSync("npx prisma migrate deploy", {
    stdio: "inherit",
    env: { ...process.env, DATABASE_URL_UNPOOLED: testDatabaseUrl() },
  });
}
