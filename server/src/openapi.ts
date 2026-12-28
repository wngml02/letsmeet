import { z } from "zod";
import * as schemas from "./schemas/meeting.js";

// 요청 스키마는 검증에 쓰는 Zod 스키마에서 만들어, 문서와 실제 검증이 어긋나지 않게 합니다.
function body(schema: z.ZodType) {
  const { $schema: _, ...json } = z.toJSONSchema(schema, { io: "input" });
  return { required: true, content: { "application/json": { schema: json } } };
}

const ERRORS: Record<number, string> = {
  400: "입력값 오류 (VALIDATION_ERROR)",
  401: "참여자 세션 없음 또는 PIN 불일치 (UNAUTHORIZED)",
  403: "방장 권한 없음 (FORBIDDEN)",
  404: "약속이 없음 (NOT_FOUND)",
  409: "확정 상태와 충돌 (MEETING_CONFIRMED, ALREADY_CONFIRMED)",
  429: "횟수 제한 초과 (RATE_LIMITED). Retry-After 헤더 포함",
};

function responses(success: Record<number, string>, ...errors: number[]) {
  const content = { "application/json": { schema: { $ref: "#/components/schemas/Error" } } };
  return {
    ...Object.fromEntries(Object.entries(success).map(([code, description]) => [code, { description }])),
    ...Object.fromEntries(errors.map((code) => [code, { description: ERRORS[code], content }])),
  };
}

const participant = [{ participantCookie: [] }];
const host = [{ hostCookie: [] }];
const id = { name: "id", in: "path", required: true, description: "약속 공개 ID", schema: { type: "string" } };

export function buildOpenApi() {
  return {
    openapi: "3.1.0",
    info: { title: "letsmeet API", version: "1.0.0", description: "시간은 자정부터 센 분(30분 단위)입니다." },
    paths: {
      "/api/health": {
        get: {
          tags: ["운영"],
          summary: "상태 확인",
          parameters: [{ name: "deep", in: "query", description: "1이면 DB까지 확인", schema: { type: "string" } }],
          responses: responses({ 200: "정상" }),
        },
      },
      "/api/meetings": {
        post: {
          tags: ["약속"],
          summary: "약속 만들기",
          requestBody: body(schemas.CreateMeetingBody),
          responses: responses({ 201: "publicId, shareUrl, hostUrl" }, 400, 429),
        },
      },
      "/api/meetings/{id}": {
        parameters: [id],
        get: {
          tags: ["약속"],
          summary: "약속 정보와 내 상태(me, isHost)",
          responses: responses({ 200: "약속 정보" }, 404),
        },
      },
      "/api/meetings/{id}/summary": {
        parameters: [id],
        get: {
          tags: ["약속"],
          summary: "모두의 날짜와 추천 3개. 응답이 없는 날짜는 days에 없음",
          responses: responses({ 200: "집계 결과" }, 404),
        },
      },
      "/api/meetings/{id}/participants": {
        parameters: [id],
        post: {
          tags: ["참여"],
          summary: "참여하거나 다시 들어오기. 세션 쿠키 발급",
          requestBody: body(schemas.JoinBody),
          responses: responses({ 200: "다시 들어옴", 201: "새로 참여" }, 400, 401, 404, 429),
        },
      },
      "/api/meetings/{id}/session": {
        parameters: [id],
        delete: { tags: ["참여"], summary: "나가기(쿠키 삭제)", responses: responses({ 204: "삭제됨" }, 404) },
      },
      "/api/meetings/{id}/me/availability": {
        parameters: [id],
        get: {
          tags: ["참여"],
          summary: "내 응답",
          security: participant,
          responses: responses({ 200: "entries" }, 401, 404),
        },
        put: {
          tags: ["참여"],
          summary: "내 응답 전체 교체. 빠진 날짜는 미선택",
          security: participant,
          requestBody: body(schemas.SaveAvailabilityBody),
          responses: responses({ 200: "저장된 entries" }, 400, 401, 404, 409),
        },
      },
      "/api/meetings/{id}/host-session": {
        parameters: [id],
        post: {
          tags: ["방장"],
          summary: "관리 링크의 토큰을 방장 쿠키로 교환",
          requestBody: body(schemas.HostSessionBody),
          responses: responses({ 204: "쿠키 발급" }, 400, 403, 404),
        },
      },
      "/api/meetings/{id}/confirm": {
        parameters: [id],
        post: {
          tags: ["방장"],
          summary: "날짜 확정",
          security: host,
          requestBody: body(schemas.ConfirmBody),
          responses: responses({ 200: "확정됨" }, 400, 403, 404, 409),
        },
        delete: {
          tags: ["방장"],
          summary: "확정 취소",
          security: host,
          responses: responses({ 204: "취소됨" }, 403, 404),
        },
      },
      "/api/meetings/{id}/calendar.ics": {
        parameters: [id],
        get: {
          tags: ["약속"],
          summary: "캘린더 파일(2시간, Asia/Seoul). 확정 중일 때만",
          responses: responses({ 200: "text/calendar" }, 404),
        },
      },
    },
    components: {
      securitySchemes: {
        participantCookie: { type: "apiKey", in: "cookie", name: "lm_session" },
        hostCookie: { type: "apiKey", in: "cookie", name: "lm_host" },
      },
      schemas: {
        Error: {
          type: "object",
          required: ["error"],
          properties: {
            error: {
              type: "object",
              required: ["code", "message"],
              properties: { code: { type: "string" }, message: { type: "string" }, details: {} },
            },
          },
        },
      },
    },
  };
}
