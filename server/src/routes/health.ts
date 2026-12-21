import { Router } from "express";
import { getPrisma } from "../db.js";

export const healthRouter = Router();

// 기본 응답은 DB를 건드리지 않습니다. 모니터링이 자주 호출해도 Neon이 잠들 수 있게 하려는 것입니다.
// ?deep=1 일 때만 DB 연결까지 확인합니다.
healthRouter.get("/", async (req, res) => {
  if (req.query.deep !== "1") {
    res.json({ status: "ok" });
    return;
  }
  const started = Date.now();
  await getPrisma().$queryRaw`SELECT 1`;
  res.json({ status: "ok", db: "ok", dbLatencyMs: Date.now() - started });
});
