import express, { type Express } from "express";
import { errorHandler, notFoundHandler } from "./middleware/error.js";
import { healthRouter } from "./routes/health.js";

/**
 * Express 앱을 조립만 하고 listen은 하지 않습니다.
 * - Vercel: api/index.ts가 이 앱을 함수로 export
 * - 로컬: src/local.ts가 listen
 * - 테스트: Supertest가 포트 없이 바로 호출
 */
export function createApp(): Express {
  const app = express();
  app.disable("x-powered-by");
  // Vercel 프록시 뒤에서 req.ip가 실제 접속 IP가 되도록 합니다(횟수 제한에 사용).
  app.set("trust proxy", 1);
  app.use(express.json({ limit: "100kb" }));

  app.use("/api/health", healthRouter);

  app.use("/api", notFoundHandler);
  app.use(errorHandler);
  return app;
}
