import { defineConfig } from "vitest/config";
import { testDatabaseUrl } from "./tests/test-db.js";

// 테스트 DB는 docker-compose의 db-test(5433)입니다. CI에서는 TEST_DATABASE_URL로 바꿉니다.
const url = testDatabaseUrl();

export default defineConfig({
  test: {
    include: ["tests/**/*.test.ts"],
    globalSetup: ["tests/global-setup.ts"],
    // server/.env 값보다 우선해서 테스트 프로세스에 주입됩니다.
    env: {
      NODE_ENV: "test",
      DATABASE_URL: url,
      DATABASE_URL_UNPOOLED: url,
      SESSION_SECRET: "test-secret-test-secret-test-secret-0000",
    },
    // 통합 테스트끼리 같은 DB를 쓰므로 파일 단위 병렬 실행을 끕니다.
    fileParallelism: false,
  },
});
