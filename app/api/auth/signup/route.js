import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { badRequest, hashPassword, prismaErrorCode, publicUserFields } from "@/lib/auth";
import { createSession } from "@/lib/session";
import { firstError, signupSchema } from "@/lib/validation";

export async function POST(req) {
  const body = await req.json().catch(() => ({}));

  // Zod checks name, email and password (strong password rules included)
  const parsed = signupSchema.safeParse(body);
  if (!parsed.success) return badRequest(firstError(parsed.error));
  const { name, email, password } = parsed.data;

  // The very first person to sign up becomes the admin. Everyone after that
  // starts as a viewer, and an admin can change their role later.
  // (A role sent by the browser is ignored on purpose.)
  const isFirstUser = (await prisma.user.count()) === 0;

  try {
    const user = await prisma.user.create({
      data: {
        name,
        email,
        password: await hashPassword(password),
        role: isFirstUser ? "ADMIN" : "VIEWER",
      },
      select: publicUserFields,
    });

    await createSession(user.id); // sign the new user in straight away
    return NextResponse.json(user, { status: 201 });
  } catch (error) {
    if (prismaErrorCode(error) === "P2002") {
      return NextResponse.json({ error: "That email is already registered" }, { status: 409 });
    }
    throw error;
  }
}
