import { createHmac, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { prisma } from "@/lib/prisma";
import { publicUserFields } from "@/lib/auth";

const COOKIE_NAME = "session";
const MAX_AGE_SECONDS = 60 * 60 * 24 * 7; // 7 days

function getSecret() {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("Set SESSION_SECRET (at least 32 characters) in your .env file");
  }
  return secret;
}

// A signature proves the cookie was created by our server and not edited
function sign(data: string) {
  return createHmac("sha256", getSecret()).update(data).digest("base64url");
}

// Cookie value looks like: <payload>.<signature>
function createToken(userId: number) {
  const payload = Buffer.from(
    JSON.stringify({ userId, exp: Date.now() + MAX_AGE_SECONDS * 1000 })
  ).toString("base64url");
  return `${payload}.${sign(payload)}`;
}

// Returns the user id if the token is genuine and not expired, otherwise null
function readToken(token: string): number | null {
  const [payload, signature] = token.split(".");
  if (!payload || !signature) return null;

  const expected = Buffer.from(sign(payload));
  const actual = Buffer.from(signature);
  if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) {
    return null;
  }

  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString());
    if (typeof data.userId !== "number" || typeof data.exp !== "number") return null;
    if (data.exp < Date.now()) return null;
    return data.userId;
  } catch {
    return null;
  }
}

// Log in: save the cookie in the browser
export async function createSession(userId: number) {
  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, createToken(userId), {
    httpOnly: true, // JavaScript in the browser cannot read it
    secure: process.env.NODE_ENV === "production", // https only when deployed
    sameSite: "lax",
    path: "/",
    maxAge: MAX_AGE_SECONDS,
  });
}

// Log out: remove the cookie
export async function destroySession() {
  const cookieStore = await cookies();
  cookieStore.delete(COOKIE_NAME);
}

// Who is logged in right now? Returns the user, or null if nobody
export async function getCurrentUser() {
  // Tell Next.js this runs for each visitor at request time (it checks the
  // cookie expiry with Date.now(), which must not be baked into a prerender)
  await connection();

  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token) return null;

  const userId = readToken(token);
  if (userId === null) return null;

  return prisma.user.findUnique({
    where: { id: userId },
    select: publicUserFields,
  });
}
