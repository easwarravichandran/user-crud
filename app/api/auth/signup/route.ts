import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  hashPassword,
  isValidEmail,
  normalizeEmail,
  passwordError,
  prismaErrorCode,
  publicUserFields,
} from "@/lib/auth";
import { createSession } from "@/lib/session";

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const email = normalizeEmail(body.email);

  if (!name || !isValidEmail(email)) {
    return NextResponse.json({ error: "Enter your name and a valid email" }, { status: 400 });
  }

  const problem = passwordError(body.password);
  if (problem) {
    return NextResponse.json({ error: problem }, { status: 400 });
  }

  try {
    const user = await prisma.user.create({
      data: { name, email, password: await hashPassword(body.password) },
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
