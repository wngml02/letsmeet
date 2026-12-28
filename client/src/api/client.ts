/** 서버의 공통 에러 형식을 화면에서 쓰기 좋게 바꾼 오류. message는 그대로 보여 줘도 되는 문장입니다. */
export class ApiError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }
}

interface ErrorBody {
  error?: { code?: string; message?: string; details?: { message?: string }[] };
}

/** 모든 API 호출이 거치는 함수. 실패하면 항상 ApiError를 던집니다. */
export async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`/api${path}`, {
      method,
      headers: body === undefined ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, "NETWORK", "연결이 불안정해요. 잠시 후 다시 해 주세요.");
  }

  if (res.status === 204) return undefined as T;
  // 서버가 아닌 곳(프록시 등)에서 온 오류는 JSON이 아닐 수 있습니다.
  const data: unknown = await res.json().catch(() => null);
  if (res.ok && data !== null) return data as T;

  const error = (data as ErrorBody | null)?.error;
  const message = error?.details?.[0]?.message ?? error?.message ?? "잠시 후 다시 시도해 주세요.";
  throw new ApiError(res.status, error?.code ?? "INTERNAL", message);
}

/** 잡은 오류를 화면에 보여 줄 문장으로 바꿉니다. */
export function errorMessage(err: unknown): string {
  return err instanceof ApiError ? err.message : "잠시 후 다시 시도해 주세요.";
}
