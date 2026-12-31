import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { cookies } from "next/headers";
import { Role } from "@prisma/client";
import { timingSafeEqual } from "crypto";
import prisma from "./prisma";

function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET?.trim();
  if (!secret || secret.length < 16) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("JWT_SECRET must be set to a strong value in production");
    }
    return "hama-logistics-dev-only-not-for-production";
  }
  return secret;
}

const JWT_EXPIRES = process.env.JWT_EXPIRES_IN || "7d";
const ADMIN_JWT_EXPIRES = process.env.ADMIN_JWT_EXPIRES_IN || "8h";
const COOKIE_NAME = "hl_session";

export type SessionPayload = {
  sub: string;
  email?: string | null;
  phone?: string | null;
  role: Role;
  name: string;
};

export async function hashPassword(password: string): Promise<string> {
  const rounds = Number(process.env.BCRYPT_ROUNDS) || 12;
  return bcrypt.hash(password, rounds);
}

export async function verifyPassword(
  password: string,
  hash: string
): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export function signToken(
  payload: SessionPayload,
  opts?: { adminSession?: boolean }
): string {
  const expiresIn = opts?.adminSession ? ADMIN_JWT_EXPIRES : JWT_EXPIRES;
  return jwt.sign(payload, getJwtSecret(), { expiresIn } as jwt.SignOptions);
}

export function verifyToken(token: string): SessionPayload | null {
  try {
    return jwt.verify(token, getJwtSecret()) as SessionPayload;
  } catch {
    return null;
  }
}

export async function setSessionCookie(
  token: string,
  opts?: { adminSession?: boolean }
) {
  const store = await cookies();
  const maxAge = opts?.adminSession ? 60 * 60 * 8 : 60 * 60 * 24 * 7;
  store.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge,
  });
}

export async function clearSessionCookie() {
  const store = await cookies();
  store.delete(COOKIE_NAME);
}

export async function getSession(): Promise<SessionPayload | null> {
  const store = await cookies();
  const token = store.get(COOKIE_NAME)?.value;
  if (!token) return null;
  return verifyToken(token);
}

export async function requireSession(roles?: Role[]): Promise<SessionPayload> {
  const session = await getSession();
  if (!session) throw new Error("UNAUTHORIZED");
  if (roles && !roles.includes(session.role)) throw new Error("FORBIDDEN");
  return session;
}

export async function getCurrentUser() {
  const session = await getSession();
  if (!session) return null;
  return prisma.user.findUnique({
    where: { id: session.sub },
    select: {
      id: true,
      email: true,
      phone: true,
      firstName: true,
      lastName: true,
      role: true,
      emailVerified: true,
      phoneVerified: true,
      avatarUrl: true,
      wallet: { select: { balance: true, currency: true } },
    },
  });
}

export function generateOtp(length = 6): string {
  let code = "";
  for (let i = 0; i < length; i++) code += Math.floor(Math.random() * 10);
  return code;
}

/** Portal service key: x-admin-service-key or Bearer. Timing-safe. Unset → false. */
export function assertAdminServiceKey(req: Request): boolean {
  const expected = process.env.ADMIN_SERVICE_KEY?.trim();
  if (!expected || expected.length < 8) return false;
  const header =
    req.headers.get("x-admin-service-key") ||
    req.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ||
    "";
  const provided = header.trim();
  if (!provided) return false;
  try {
    const a = Buffer.from(provided);
    const b = Buffer.from(expected);
    if (a.length !== b.length) return false;
    return timingSafeEqual(a, b);
  } catch {
    return false;
  }
}
