import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  hashPassword,
  isValidEmail,
  normalizeEmail,
  passwordError,
  prismaErrorCode,
  publicUserFields,
  unauthorized,
} from "@/lib/auth";
import { getCurrentUser } from "@/lib/session";

// READ all users
export async function GET() {
  if (!(await getCurrentUser())) return unauthorized();

  const users = await prisma.user.findMany({
    select: publicUserFields,
    orderBy: { id: "asc" },
  });
  return NextResponse.json(users);
}

// CREATE a user
export async function POST(req: Request) {
  if (!(await getCurrentUser())) return unauthorized();

  const body = await req.json().catch(() => ({}));
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const email = normalizeEmail(body.email);

  if (!name || !isValidEmail(email)) {
    return NextResponse.json({ error: "Enter a name and a valid email" }, { status: 400 });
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
    return NextResponse.json(user, { status: 201 });
  } catch (error) {
    if (prismaErrorCode(error) === "P2002") {
      return NextResponse.json({ error: "Email already exists" }, { status: 409 });
    }
    throw error;
  }
}
