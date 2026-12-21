import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { cookies } from "next/headers";
import { Role } from "@prisma/client";
import prisma from "./prisma";

function requireJwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 16) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("JWT_SECRET must be set (min 16 characters) in production");
    }
    // Dev only — never a fixed string that could ship to production
    if (!(globalThis as { __hlDevJwt?: string }).__hlDevJwt) {
      (globalThis as { __hlDevJwt?: string }).__hlDevJwt = require("crypto")
        .randomBytes(32)
        .toString("hex");
      console.warn(
        "[auth] JWT_SECRET unset — ephemeral dev secret (tokens invalid after restart)"
      );
    }
    return (globalThis as { __hlDevJwt: string }).__hlDevJwt;
  }
  return secret;
}

const JWT_EXPIRES = process.env.JWT_EXPIRES_IN || "7d";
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

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export function signToken(payload: SessionPayload): string {
  return jwt.sign(payload, requireJwtSecret(), {
    expiresIn: JWT_EXPIRES,
  } as jwt.SignOptions);
}

export function verifyToken(token: string): SessionPayload | null {
  try {
    return jwt.verify(token, requireJwtSecret()) as SessionPayload;
  } catch {
    return null;
  }
}

export async function setSessionCookie(token: string) {
  const store = await cookies();
  store.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    // 7d default documented: long-lived ops staff sessions; override JWT_EXPIRES_IN if needed
    maxAge: 60 * 60 * 24 * 7,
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
