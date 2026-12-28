export type ErrorCode =
  | "VALIDATION_ERROR"
  | "UNAUTHORIZED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "MEETING_CONFIRMED"
  | "ALREADY_CONFIRMED"
  | "RATE_LIMITED"
  | "INTERNAL";

/** 서비스 계층이 던지는 예상된 오류. errorHandler가 공통 형식으로 바꿔 응답합니다. */
export class AppError extends Error {
  constructor(
    readonly status: number,
    readonly code: ErrorCode,
    message: string,
    readonly details?: unknown,
  ) {
    super(message);
    this.name = "AppError";
  }
}

/** 횟수 제한 초과. errorHandler가 Retry-After 헤더를 붙입니다. */
export class RateLimitedError extends AppError {
  constructor(readonly retryAfterSec: number) {
    super(429, "RATE_LIMITED", "시도가 너무 많아요. 잠시 후 다시 해 주세요.");
  }
}

export interface ErrorBody {
  error: { code: ErrorCode; message: string; details?: unknown };
}
