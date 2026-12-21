import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "./generated/prisma/client.js";
import { getEnv } from "./config/env.js";

let prisma: PrismaClient | undefined;

/**
 * 함수 인스턴스 하나당 PrismaClient 하나만 만듭니다.
 * 요청 사이에 커넥션을 재사용하려는 것이고, 업무 상태를 메모리에 두는 것은 아닙니다.
 */
export function getPrisma(): PrismaClient {
  prisma ??= new PrismaClient({
    adapter: new PrismaPg({ connectionString: getEnv().DATABASE_URL }),
  });
  return prisma;
}
