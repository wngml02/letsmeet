import "dotenv/config";
import { defineConfig } from "prisma/config";

// Prisma CLI(migrate 등)는 직접 연결 주소를 씁니다.
// PgBouncer(풀링)를 거치면 마이그레이션의 advisory lock 등이 제대로 동작하지 않기 때문입니다.
// `prisma generate`는 DB에 접속하지 않으므로, 주소가 없어도 실패하지 않게 빈 문자열을 허용합니다.
export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    url: process.env.DATABASE_URL_UNPOOLED ?? "",
  },
});
