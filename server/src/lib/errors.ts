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

export interface ErrorBody {
  error: { code: ErrorCode; message: string; details?: unknown };
}
