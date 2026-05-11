import { createHmac, timingSafeEqual } from "crypto";
import { Role } from "@prisma/client";

export type AuthUser = {
  id: string;
  username: string;
  displayName: string;
  role: Role;
};

type JwtPayload = AuthUser & { exp: number; iat: number };

function base64Url(input: Buffer | string) {
  return Buffer.from(input).toString("base64url");
}

function sign(input: string, secret: string) {
  return createHmac("sha256", secret).update(input).digest("base64url");
}

export function issueJwt(user: AuthUser, secret: string, ttlSeconds: number) {
  const now = Math.floor(Date.now() / 1000);
  const header = { alg: "HS256", typ: "JWT" };
  const payload: JwtPayload = { ...user, iat: now, exp: now + ttlSeconds };
  const unsigned = `${base64Url(JSON.stringify(header))}.${base64Url(JSON.stringify(payload))}`;
  return `${unsigned}.${sign(unsigned, secret)}`;
}

export function verifyJwt(token: string, secret: string): JwtPayload | null {
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [header, payload, signature] = parts;
  const unsigned = `${header}.${payload}`;
  const expected = sign(unsigned, secret);
  const expectedBuffer = Buffer.from(expected);
  const actualBuffer = Buffer.from(signature);
  if (expectedBuffer.length !== actualBuffer.length || !timingSafeEqual(expectedBuffer, actualBuffer)) return null;

  try {
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as JwtPayload;
    if (!parsed.id || !parsed.username || !parsed.displayName || !parsed.role || !parsed.exp) return null;
    if (parsed.exp < Math.floor(Date.now() / 1000)) return null;
    return parsed;
  } catch {
    return null;
  }
}
