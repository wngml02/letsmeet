import { z } from "zod";
import { addYears, isValidDate } from "../domain/date.js";
import { DAY_END, DAY_START, TIME_STEP } from "../domain/time.js";

const dateString = z
  .string()
  .refine(isValidDate, "YYYY-MM-DD 형식의 실제 날짜여야 합니다")
  .meta({ format: "date", example: "2026-12-27" });

// PostgreSQL 텍스트에는 NUL 문자를 저장할 수 없어 여기서 막습니다.
const text = z.string().refine((v) => !v.includes("\0"), "사용할 수 없는 문자가 있습니다");
const singleLine = text.refine((v) => !/[\r\n]/.test(v), "줄바꿈은 쓸 수 없습니다");

const startMin = z.int().min(DAY_START).max(DAY_END - TIME_STEP).multipleOf(TIME_STEP);
const endMin = z.int().min(TIME_STEP).max(DAY_END).multipleOf(TIME_STEP);

export const CreateMeetingBody = z
  .object({ name: singleLine.trim().min(1).max(40), startDate: dateString, endDate: dateString })
  .refine((b) => b.startDate <= b.endDate, {
    path: ["endDate"],
    message: "종료일은 시작일보다 빠를 수 없습니다",
  })
  .refine((b) => !isValidDate(b.startDate) || b.endDate <= addYears(b.startDate, 1), {
    path: ["endDate"],
    message: "후보 기간은 1년까지입니다",
  });

export const JoinBody = z.object({
  // 같은 글자가 기기마다 다른 코드로 들어와도(NFD/NFC) 같은 닉네임이 되게 맞춥니다.
  nickname: singleLine.normalize("NFC").trim().min(1).max(12),
  pin: z.string().regex(/^\d{4}$/, "숫자 4자리여야 합니다"),
});

const Entry = z
  .object({
    date: dateString,
    status: z.enum(["AVAILABLE", "MAYBE", "UNAVAILABLE"]),
    startMin: startMin.nullish(),
    endMin: endMin.nullish(),
    memo: text.trim().max(200, "한마디는 200자까지 쓸 수 있어요.").nullish(),
  })
  // 불가면 시간을 저장하지 않습니다.
  .transform((e) => ({
    date: e.date,
    status: e.status,
    startMin: e.status === "UNAVAILABLE" ? null : (e.startMin ?? null),
    endMin: e.status === "UNAVAILABLE" ? null : (e.endMin ?? null),
    memo: e.memo || null,
  }))
  .refine((e) => e.startMin === null || e.endMin === null || e.startMin < e.endMin, {
    path: ["endMin"],
    message: "끝은 시작보다 늦어야 합니다",
  });

export const SaveAvailabilityBody = z.object({
  entries: z
    .array(Entry)
    .max(367) // 1년(윤년이면 양 끝을 포함해 367일)
    .refine((list) => new Set(list.map((e) => e.date)).size === list.length, "같은 날짜가 두 번 있습니다"),
});

export const HostSessionBody = z.object({ token: z.string().min(1).max(100) });
export const ConfirmBody = z.object({ date: dateString, startMin });

export type CreateMeetingInput = z.infer<typeof CreateMeetingBody>;
export type JoinInput = z.infer<typeof JoinBody>;
export type AvailabilityEntry = z.infer<typeof SaveAvailabilityBody>["entries"][number];
export type ConfirmInput = z.infer<typeof ConfirmBody>;
