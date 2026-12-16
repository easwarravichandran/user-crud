import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  badRequest,
  forbidden,
  hashPassword,
  prismaErrorCode,
  publicUserFields,
  unauthorized,
} from "@/lib/auth";
import { can } from "@/lib/permissions";
import { getCurrentUser } from "@/lib/session";
import { createUserSchema, firstError } from "@/lib/validation";

// READ all users (every role can view)
export async function GET() {
  const currentUser = await getCurrentUser();
  if (!currentUser) return unauthorized();
  if (!can(currentUser.role, "view")) return forbidden();

  const users = await prisma.user.findMany({
    select: publicUserFields,
    orderBy: { id: "asc" },
  });
  return NextResponse.json(users);
}

// CREATE a user (admin only)
export async function POST(req) {
  const currentUser = await getCurrentUser();
  if (!currentUser) return unauthorized();
  if (!can(currentUser.role, "create")) return forbidden("Only admins can add users");

  const body = await req.json().catch(() => ({}));
  const parsed = createUserSchema.safeParse(body);
  if (!parsed.success) return badRequest(firstError(parsed.error));
  const { name, email, password, role } = parsed.data;

  try {
    const user = await prisma.user.create({
      data: { name, email, password: await hashPassword(password), role },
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
