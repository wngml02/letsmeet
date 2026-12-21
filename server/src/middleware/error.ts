import type { ErrorRequestHandler, RequestHandler } from "express";
import { ZodError } from "zod";
import { AppError, type ErrorBody } from "../lib/errors.js";

export const notFoundHandler: RequestHandler = (_req, _res, next) => {
  next(new AppError(404, "NOT_FOUND", "요청한 주소를 찾을 수 없어요."));
};

// Express 5는 async 핸들러에서 던진 오류도 여기로 넘겨줍니다.
export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  let status = 500;
  let body: ErrorBody = { error: { code: "INTERNAL", message: "잠시 후 다시 시도해 주세요." } };

  if (err instanceof AppError) {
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
  } else if (isBodyParseError(err)) {
    status = 400;
    body = { error: { code: "VALIDATION_ERROR", message: "요청 본문을 읽을 수 없어요." } };
  } else {
    console.error(err);
  }

  res.status(status).json(body);
};

function isBodyParseError(err: unknown): boolean {
  return typeof err === "object" && err !== null && "type" in err && err.type === "entity.parse.failed";
}
