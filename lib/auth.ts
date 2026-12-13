import { randomBytes, scrypt, timingSafeEqual } from "crypto";
import { NextResponse } from "next/server";

// scrypt is a slow, password-safe hashing function built into Node
function scryptAsync(password: string, salt: string, keyLength: number) {
  return new Promise<Buffer>((resolve, reject) => {
    scrypt(password, salt, keyLength, (error, key) => {
      if (error) reject(error);
      else resolve(key);
    });
  });
}

export const MIN_PASSWORD_LENGTH = 8;
export const MAX_PASSWORD_LENGTH = 128;

// The only user fields we ever send to the browser (never the password hash)
export const publicUserFields = { id: true, name: true, email: true } as const;

// ---- Passwords ----

// Turn a password into "salt:hash" so the real password is never stored
export async function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const key = await scryptAsync(password, salt, 64);
  return `${salt}:${key.toString("hex")}`;
}

// Check a typed password against the stored "salt:hash"
export async function verifyPassword(password: string, stored: string) {
  const [salt, keyHex] = stored.split(":");
  if (!salt || !keyHex) return false;

  const key = await scryptAsync(password, salt, 64);
  const storedKey = Buffer.from(keyHex, "hex");

  return key.length === storedKey.length && timingSafeEqual(key, storedKey);
}

// ---- Input checks ----

export function normalizeEmail(value: unknown) {
  return typeof value === "string" ? value.trim().toLowerCase() : "";
}

export function isValidEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export function passwordError(password: unknown) {
  if (typeof password !== "string" || password.length < MIN_PASSWORD_LENGTH) {
    return `Password must be at least ${MIN_PASSWORD_LENGTH} characters`;
  }
  if (password.length > MAX_PASSWORD_LENGTH) {
    return `Password must be at most ${MAX_PASSWORD_LENGTH} characters`;
  }
  return null;
}

// ---- Shared responses ----

export function unauthorized() {
  return NextResponse.json({ error: "Please log in first" }, { status: 401 });
}

// Prisma error codes: P2002 = duplicate value, P2025 = record not found
export function prismaErrorCode(error: unknown) {
  if (typeof error === "object" && error !== null && "code" in error) {
    return String((error as { code: unknown }).code);
  }
  return null;
}
