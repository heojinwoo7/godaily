import { createHmac, timingSafeEqual } from "node:crypto";

export const AUTH_COOKIE = "godaily_auth";

// 설정값이 없으면 null → 아무도 못 들어온다.
export function authToken(): string | null {
  const password = process.env.SITE_PASSWORD;
  const secret = process.env.SESSION_SECRET;
  if (!password || !secret) return null;
  return createHmac("sha256", secret).update(password).digest("hex");
}

export function isValidToken(value: string | undefined): boolean {
  const token = authToken();
  if (!token || !value || value.length !== token.length) return false;
  return timingSafeEqual(Buffer.from(value), Buffer.from(token));
}
