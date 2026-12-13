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
import { destroySession, getCurrentUser } from "@/lib/session";

type Context = { params: Promise<{ id: string }> };

async function getId(context: Context) {
  const id = Number((await context.params).id);
  return Number.isInteger(id) ? id : null;
}

// READ one user
export async function GET(_req: Request, context: Context) {
  if (!(await getCurrentUser())) return unauthorized();

  const id = await getId(context);
  if (id === null) return NextResponse.json({ error: "Invalid user id" }, { status: 400 });

  const user = await prisma.user.findUnique({ where: { id }, select: publicUserFields });
  if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });

  return NextResponse.json(user);
}

// UPDATE a user (only the fields that are sent are changed)
export async function PUT(req: Request, context: Context) {
  if (!(await getCurrentUser())) return unauthorized();

  const id = await getId(context);
  if (id === null) return NextResponse.json({ error: "Invalid user id" }, { status: 400 });

  const body = await req.json().catch(() => ({}));
  const data: { name?: string; email?: string; password?: string } = {};

  if (typeof body.name === "string" && body.name.trim()) {
    data.name = body.name.trim();
  }

  if (body.email !== undefined) {
    const email = normalizeEmail(body.email);
    if (!isValidEmail(email)) {
      return NextResponse.json({ error: "Enter a valid email" }, { status: 400 });
    }
    data.email = email;
  }

  // An empty password means "keep the current one"
  if (body.password) {
    const problem = passwordError(body.password);
    if (problem) return NextResponse.json({ error: problem }, { status: 400 });
    data.password = await hashPassword(body.password);
  }

  try {
    const user = await prisma.user.update({ where: { id }, data, select: publicUserFields });
    return NextResponse.json(user);
  } catch (error) {
    const code = prismaErrorCode(error);
    if (code === "P2002") return NextResponse.json({ error: "Email already exists" }, { status: 409 });
    if (code === "P2025") return NextResponse.json({ error: "User not found" }, { status: 404 });
    throw error;
  }
}

// DELETE a user
export async function DELETE(_req: Request, context: Context) {
  const currentUser = await getCurrentUser();
  if (!currentUser) return unauthorized();

  const id = await getId(context);
  if (id === null) return NextResponse.json({ error: "Invalid user id" }, { status: 400 });

  try {
    await prisma.user.delete({ where: { id } });
  } catch (error) {
    if (prismaErrorCode(error) === "P2025") {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }
    throw error;
  }

  // If you deleted your own account, you are logged out too
  const selfDeleted = id === currentUser.id;
  if (selfDeleted) await destroySession();

  return NextResponse.json({ message: "User deleted", selfDeleted });
}
