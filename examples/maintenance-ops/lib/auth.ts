// Demo auth adapter: the sign-in picker chooses one of the seeded users, and the session is an
// HMAC-signed user id in a cookie. Good enough for a demo, not for production. Real apps plug
// their own auth into totalmod's getRequester (lib/totalmod.ts).
import { createHmac, timingSafeEqual } from "node:crypto";
import { eq } from "drizzle-orm";
import { cookies } from "next/headers";
import { getDb } from "./db";
import { type User, users } from "./db/schema";
import { getMode } from "./mode";

export const SESSION_COOKIE = "mops_session";

function secret(): string {
  const value = process.env.DEMO_SESSION_SECRET;
  if (value) return value;
  if (getMode() === "mock" || process.env.NODE_ENV !== "production") return "local-session-secret";
  throw new Error("DEMO_SESSION_SECRET is not set.");
}

function sign(userId: string): string {
  return createHmac("sha256", secret()).update(userId).digest("base64url");
}

export function sessionValue(userId: string): string {
  return `${userId}.${sign(userId)}`;
}

/** Returns the user id from a cookie value, or null if it was tampered with. */
export function verifySession(value: string | undefined): string | null {
  if (!value) return null;
  const dot = value.lastIndexOf(".");
  if (dot <= 0) return null;
  const userId = value.slice(0, dot);
  const given = Buffer.from(value.slice(dot + 1));
  const expected = Buffer.from(sign(userId));
  return given.length === expected.length && timingSafeEqual(given, expected) ? userId : null;
}

export async function getCurrentUser(): Promise<User | null> {
  const userId = verifySession((await cookies()).get(SESSION_COOKIE)?.value);
  if (!userId) return null;
  const db = await getDb();
  const [user] = await db.select().from(users).where(eq(users.id, userId));
  return user ?? null;
}

export async function findUser(userId: string): Promise<User | null> {
  const db = await getDb();
  const [user] = await db.select().from(users).where(eq(users.id, userId));
  return user ?? null;
}

export async function startSession(userId: string): Promise<void> {
  (await cookies()).set(SESSION_COOKIE, sessionValue(userId), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
  });
}

export async function endSession(): Promise<void> {
  (await cookies()).delete(SESSION_COOKIE);
}

/** The tenant for signed-out pages (the sign-in picker). One tenant per deployment in the demo. */
export function defaultTenantId(): string {
  return process.env.DEFAULT_TENANT_ID || "northwind";
}
