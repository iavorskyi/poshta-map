import "server-only";
import { createHmac, randomInt, timingSafeEqual } from "crypto";

export const LOGIN_CODE_TTL_MS = 10 * 60 * 1000; // 10 хвилин
export const LOGIN_CODE_MAX_ATTEMPTS = 5; // невдалих спроб на один код
export const LOGIN_CODE_RESEND_COOLDOWN_MS = 60 * 1000; // не частіше разу на хвилину
export const LOGIN_CODE_MAX_PER_HOUR = 5; // кодів на акаунт за годину

export function normalizeEmail(raw: string): string {
  return raw.trim().toLowerCase();
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 254;
}

export function generateLoginCode(): string {
  return String(randomInt(0, 1_000_000)).padStart(6, "0");
}

function getSecret(): string {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 8) {
    throw new Error("AUTH_SECRET is missing or too short.");
  }
  return secret;
}

// HMAC з AUTH_SECRET: у БД не лежить сам код, а перебір обмежений
// LOGIN_CODE_MAX_ATTEMPTS і TTL.
export function hashLoginCode(postmanId: number, code: string): string {
  return createHmac("sha256", getSecret())
    .update(`login-code:${postmanId}:${code}`)
    .digest("hex");
}

export function loginCodeMatches(
  postmanId: number,
  code: string,
  storedHash: string
): boolean {
  const a = Buffer.from(hashLoginCode(postmanId, code), "hex");
  const b = Buffer.from(storedHash, "hex");
  return a.length === b.length && timingSafeEqual(a, b);
}
