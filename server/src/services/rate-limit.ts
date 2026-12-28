import { hmac } from "../lib/crypto.js";
import { RateLimitedError } from "../lib/errors.js";
import * as rateLimits from "../repositories/rate-limit.js";

interface Rule {
  name: string;
  limit: number;
  windowSec: number;
}

const MINUTE = 60;
const DAY = 24 * 60 * MINUTE;

const CREATE_BY_IP: Rule = { name: "create", limit: 20, windowSec: 60 * MINUTE };
const JOIN_BY_IP: Rule = { name: "join", limit: 30, windowSec: 15 * MINUTE };
// 하루 30번이면 1만 가지 PIN을 다 넣어 보는 데 약 1년이 걸립니다.
const PIN_RULES: Rule[] = [
  { name: "pin-short", limit: 5, windowSec: 15 * MINUTE },
  { name: "pin-day", limit: 30, windowSec: DAY },
];

export const limitCreate = (ip: string) => consume(CREATE_BY_IP, hashIp(ip));
export const limitJoin = (ip: string, publicId: string) => consume(JOIN_BY_IP, `${publicId}:${hashIp(ip)}`);

/** PIN을 확인하기 전에 먼저 셉니다. 그래야 동시에 여러 번 보내도 제한을 넘지 못합니다. */
export async function limitPin(participantId: string): Promise<void> {
  for (const rule of PIN_RULES) await consume(rule, participantId);
}

/** PIN이 맞으면 초기화해서, 결과적으로 틀린 횟수만 쌓이게 합니다. */
export const resetPin = (participantId: string) =>
  rateLimits.reset(PIN_RULES.map((rule) => `${rule.name}:${participantId}`));

async function consume(rule: Rule, subject: string): Promise<void> {
  const now = Date.now();
  const windowMs = rule.windowSec * 1000;
  const start = Math.floor(now / windowMs) * windowMs;
  const end = start + windowMs;

  // 응답을 보낸 뒤에는 함수가 멈출 수 있어, 만료된 행은 요청 중에 가끔(1%) 지웁니다.
  if (Math.random() < 0.01) await rateLimits.deleteExpired(new Date(now));

  const count = await rateLimits.increment(`${rule.name}:${subject}`, new Date(start), new Date(end));
  if (count > rule.limit) throw new RateLimitedError(Math.ceil((end - now) / 1000));
}

/** 접속 IP를 그대로 저장하지 않습니다. */
function hashIp(ip: string): string {
  return hmac(`ip:${ip}`);
}
