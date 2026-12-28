import { createHash, createHmac, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { getEnv } from "../config/env.js";

/** 추측할 수 없는 URL용 랜덤 값. 16바이트면 22자, 32바이트면 43자입니다. */
export function randomToken(bytes: number): string {
  return randomBytes(bytes).toString("base64url");
}

/** 32바이트 랜덤 토큰용. 원래 값을 추측할 수 없으므로 느린 해시가 필요 없습니다. */
export function sha256(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

export function hmac(value: string): string {
  return createHmac("sha256", getEnv().SESSION_SECRET).update(value).digest("base64url");
}

export function safeEqual(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

/** PIN은 경우의 수가 1만 개뿐이라, DB가 유출됐을 때 시간을 끌도록 느린 해시(scrypt)를 씁니다. */
export async function hashPin(pin: string): Promise<string> {
  const salt = randomToken(16);
  return ["scrypt", salt, await derive(pin, salt)].join("$");
}

export async function verifyPin(pin: string, stored: string): Promise<boolean> {
  const [, salt, hash] = stored.split("$");
  if (!salt || !hash) return false;
  return safeEqual(await derive(pin, salt), hash);
}

function derive(pin: string, salt: string): Promise<string> {
  return new Promise((resolve, reject) => {
    scrypt(pin, salt, 32, (err, key) => (err ? reject(err) : resolve(key.toString("base64url"))));
  });
}
