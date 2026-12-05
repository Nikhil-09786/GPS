import { createHmac, timingSafeEqual } from "node:crypto";

const COOKIE_NAME = "gps_session";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7;

export type AccountType = "user" | "establishment";
export type AppSession = {
  username: string;
  accountType: AccountType;
  expiresAt: number;
};

function configuredSecret(): string | null {
  const secret = process.env.SESSION_SECRET;
  return secret && Buffer.byteLength(secret, "utf8") >= 32 ? secret : null;
}

function sign(payload: string, secret: string): Buffer {
  return createHmac("sha256", secret).update(payload).digest();
}

export function createSessionCookie(username: string, accountType: AccountType): string {
  const secret = configuredSecret();
  if (!secret) throw new Error("SESSION_SECRET must be configured with at least 32 bytes.");

  const payload = Buffer.from(JSON.stringify({
    username,
    accountType,
    expiresAt: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS
  })).toString("base64url");
  const signature = sign(payload, secret).toString("base64url");
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";

  return `${COOKIE_NAME}=${payload}.${signature}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${SESSION_TTL_SECONDS}${secure}`;
}

export function clearSessionCookie(): string {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return `${COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure}`;
}

export function getSession(request: Request): AppSession | null {
  const secret = configuredSecret();
  if (!secret) return null;

  const cookieHeader = request.headers.get("cookie") || "";
  const token = cookieHeader.split(";").map((part) => part.trim())
    .find((part) => part.startsWith(`${COOKIE_NAME}=`))
    ?.slice(COOKIE_NAME.length + 1);
  if (!token) return null;

  const [payload, providedSignature, extra] = token.split(".");
  if (!payload || !providedSignature || extra !== undefined) return null;

  let actualSignature: Buffer;
  try {
    actualSignature = Buffer.from(providedSignature, "base64url");
  } catch {
    return null;
  }

  const expectedSignature = sign(payload, secret);
  if (
    actualSignature.length !== expectedSignature.length ||
    !timingSafeEqual(actualSignature, expectedSignature)
  ) return null;

  try {
    const session = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as AppSession;
    if (
      typeof session.username !== "string" ||
      !/^[a-z0-9._]{3,30}$/.test(session.username) ||
      !["user", "establishment"].includes(session.accountType) ||
      !Number.isInteger(session.expiresAt) ||
      session.expiresAt <= Math.floor(Date.now() / 1000)
    ) return null;
    return session;
  } catch {
    return null;
  }
}
