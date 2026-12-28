import type { Request, Response } from "express";
import { getEnv } from "../config/env.js";
import { hmac, safeEqual } from "./crypto.js";

/**
 * 서명 쿠키. 값은 "주체.만료시각.서명"이고, 서명에는 종류와 약속 ID도 들어갑니다.
 * 그래서 다른 약속의 쿠키를 가져다 쓰거나 참여자 쿠키를 방장 쿠키로 바꿔 쓸 수 없습니다.
 */
type SessionKind = "participant" | "host";

const COOKIE_NAME: Record<SessionKind, string> = { participant: "lm_session", host: "lm_host" };
const MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000;

function sign(kind: SessionKind, publicId: string, subject: string, expiresAt: string): string {
  return hmac(["session", kind, publicId, subject, expiresAt].join(":"));
}

function cookieOptions(publicId: string) {
  const env = getEnv();
  return {
    httpOnly: true,
    // NODE_ENV가 빠지더라도 Vercel에서는 항상 Secure가 켜지게 합니다.
    secure: env.NODE_ENV === "production" || env.VERCEL !== undefined,
    sameSite: "lax" as const,
    path: `/api/meetings/${publicId}`,
  };
}

export function setSession(res: Response, kind: SessionKind, publicId: string, subject: string): void {
  const expiresAt = String(Date.now() + MAX_AGE_MS);
  const value = [subject, expiresAt, sign(kind, publicId, subject, expiresAt)].join(".");
  res.cookie(COOKIE_NAME[kind], value, { ...cookieOptions(publicId), maxAge: MAX_AGE_MS });
}

export function clearSession(res: Response, kind: SessionKind, publicId: string): void {
  res.clearCookie(COOKIE_NAME[kind], cookieOptions(publicId));
}

/** 서명과 만료를 확인하고 주체(참여자 ID 등)를 돌려줍니다. 하나라도 틀리면 null입니다. */
export function readSession(req: Request, kind: SessionKind, publicId: string): string | null {
  const [subject, expiresAt, signature] = readCookie(req, COOKIE_NAME[kind])?.split(".") ?? [];
  if (!subject || !expiresAt || !signature) return null;
  if (!safeEqual(signature, sign(kind, publicId, subject, expiresAt))) return null;
  return Number(expiresAt) > Date.now() ? subject : null;
}

function readCookie(req: Request, name: string): string | undefined {
  // 우리가 만드는 값은 base64url, 숫자, UUID, 점뿐이라 디코딩이 필요 없습니다.
  return req.headers.cookie
    ?.split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${name}=`))
    ?.slice(name.length + 1);
}
