import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../../src/app.js";

const app = createApp();

describe("GET /api/health", () => {
  it("기본 응답은 DB 없이 ok를 돌려준다", async () => {
    const res = await request(app).get("/api/health");
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: "ok" });
  });

  it("deep=1이면 DB 연결까지 확인한다", async () => {
    const res = await request(app).get("/api/health?deep=1");
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ status: "ok", db: "ok" });
    expect(typeof res.body.dbLatencyMs).toBe("number");
  });
});

describe("공통 에러 형식", () => {
  it("없는 API 주소는 404와 공통 에러 형식으로 응답한다", async () => {
    const res = await request(app).get("/api/nope");
    expect(res.status).toBe(404);
    expect(res.body).toEqual({ error: { code: "NOT_FOUND", message: expect.any(String) } });
  });

  it("JSON 본문이 깨지면 400 VALIDATION_ERROR로 응답한다", async () => {
    const res = await request(app).post("/api/health").set("Content-Type", "application/json").send("{bad");
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
  });
});
