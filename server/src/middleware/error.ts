import type { ErrorRequestHandler, RequestHandler } from "express";
import { ZodError } from "zod";
import { AppError, RateLimitedError, type ErrorBody } from "../lib/errors.js";

export const notFoundHandler: RequestHandler = (_req, _res, next) => {
  next(new AppError(404, "NOT_FOUND", "요청한 주소를 찾을 수 없어요."));
};

// Express 5는 async 핸들러에서 던진 오류도 여기로 넘겨줍니다.
export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  let status = 500;
  let body: ErrorBody = { error: { code: "INTERNAL", message: "잠시 후 다시 시도해 주세요." } };

  if (err instanceof AppError) {
    if (err instanceof RateLimitedError) res.set("Retry-After", String(err.retryAfterSec));
    status = err.status;
    body = { error: { code: err.code, message: err.message, details: err.details } };
  } else if (err instanceof ZodError) {
    status = 400;
    body = {
      error: {
        code: "VALIDATION_ERROR",
        message: "입력값을 확인해 주세요.",
        details: err.issues.map((i) => ({ path: i.path.join("."), message: i.message })),
      },
    };
  } else if (isBodyError(err)) {
    status = 400;
    body = { error: { code: "VALIDATION_ERROR", message: "요청 본문을 읽을 수 없어요." } };
  } else {
    console.error(err);
  }

  res.status(status).json(body);
};

/** 깨진 JSON, 너무 큰 본문처럼 express.json()이 4xx로 표시한 오류 */
function isBodyError(err: unknown): boolean {
  if (typeof err !== "object" || err === null || !("type" in err) || !("status" in err)) return false;
  return typeof err.type === "string" && typeof err.status === "number" && err.status >= 400 && err.status < 500;
}
