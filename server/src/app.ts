import express, { type Express } from "express";
import { errorHandler, notFoundHandler } from "./middleware/error.js";
import { docsRouter } from "./routes/docs.js";
import { healthRouter } from "./routes/health.js";
import { meetingsRouter } from "./routes/meetings.js";
import { pagesRouter } from "./routes/pages.js";

/**
 * Express 앱을 조립만 하고 listen은 하지 않습니다.
 * - Vercel: api/index.ts가 이 앱을 함수로 export
 * - 로컬: src/local.ts가 listen
 * - 테스트: Supertest가 포트 없이 바로 호출
 */
export function createApp(options: { readIndex?: () => string } = {}): Express {
  const app = express();
  app.disable("x-powered-by");
  // Vercel 프록시 뒤에서 req.ip가 실제 접속 IP가 되도록 합니다(횟수 제한에 사용).
  app.set("trust proxy", 1);
  // 1년 치 날짜에 200자 한글 메모를 모두 채워도(약 270KB) 저장되는 크기입니다.
  app.use(express.json({ limit: "512kb" }));

  app.use("/api/health", healthRouter);
  app.use("/api/meetings", meetingsRouter);
  app.use("/api", docsRouter);

  app.use(pagesRouter(options.readIndex));

  app.use("/api", notFoundHandler);
  app.use(errorHandler);
  return app;
}
