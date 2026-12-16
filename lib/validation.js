import { z } from "zod";
import { ROLES } from "@/lib/permissions";

// These rules run in the browser (instant feedback) AND on the server (the
// real protection, because anyone can skip the browser form).

export const PASSWORD_HINT =
  "At least 8 characters, with an uppercase letter, a lowercase letter and a number.";

export const nameSchema = z
  .string({ error: "Name is required" })
  .trim()
  .min(1, "Name is required")
  .max(100, "Name must be at most 100 characters");

// Trims spaces and lowercases the email, then checks it looks like an email
export const emailSchema = z
  .string({ error: "Email is required" })
  .trim()
  .toLowerCase()
  .pipe(z.email("Enter a valid email"));

// Strong password: letters (upper + lower) and numbers, 8 or more characters
export const passwordSchema = z
  .string({ error: "Password is required" })
  .min(8, "Password must be at least 8 characters")
  .max(128, "Password must be at most 128 characters")
  .regex(/[a-z]/, "Password must include a lowercase letter")
  .regex(/[A-Z]/, "Password must include an uppercase letter")
  .regex(/[0-9]/, "Password must include a number");

export const roleSchema = z.enum(ROLES, { error: "Choose a valid role" });

// Sign up: anyone can do it (the role is NOT part of this, it is set by the server)
export const signupSchema = z.object({
  name: nameSchema,
  email: emailSchema,
  password: passwordSchema,
});

// Log in: only checks that something was typed. The strength rules are NOT
// applied here, so people with older, weaker passwords can still log in.
export const loginSchema = z.object({
  email: emailSchema,
  password: z.string({ error: "Password is required" }).min(1, "Password is required"),
});

// Admin adds a user
export const createUserSchema = signupSchema.extend({
  role: roleSchema.default("VIEWER"),
});

// Editing a user: every field is optional. An empty password means "keep the current one".
export const updateUserSchema = z.object({
  name: nameSchema.optional(),
  email: emailSchema.optional(),
  password: z
    .string()
    .optional()
    .superRefine((value, ctx) => {
      if (!value) return;
      const result = passwordSchema.safeParse(value);
      if (!result.success) {
        ctx.addIssue({ code: "custom", message: result.error.issues[0].message });
      }
    }),
  role: roleSchema.optional(),
});

// The first error message, ready to show to the user
export function firstError(error) {
  return error.issues[0]?.message ?? "Invalid input";
}
