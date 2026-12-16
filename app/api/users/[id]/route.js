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
import { destroySession, getCurrentUser } from "@/lib/session";
import { firstError, updateUserSchema } from "@/lib/validation";

async function getId(context) {
  const id = Number((await context.params).id);
  return Number.isInteger(id) ? id : null;
}

function countAdmins() {
  return prisma.user.count({ where: { role: "ADMIN" } });
}

// READ one user (every role can view)
export async function GET(_req, context) {
  const currentUser = await getCurrentUser();
  if (!currentUser) return unauthorized();
  if (!can(currentUser.role, "view")) return forbidden();

  const id = await getId(context);
  if (id === null) return badRequest("Invalid user id");

  const user = await prisma.user.findUnique({ where: { id }, select: publicUserFields });
  if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });

  return NextResponse.json(user);
}

// UPDATE a user (admin and editor). Only the fields that are sent are changed.
export async function PUT(req, context) {
  const currentUser = await getCurrentUser();
  if (!currentUser) return unauthorized();
  if (!can(currentUser.role, "edit")) return forbidden("You don't have permission to edit users");

  const id = await getId(context);
  if (id === null) return badRequest("Invalid user id");

  const target = await prisma.user.findUnique({ where: { id }, select: { id: true, role: true } });
  if (!target) return NextResponse.json({ error: "User not found" }, { status: 404 });

  // An editor must not be able to take over an admin account (for example by
  // changing the admin's password), so admin accounts are off limits to editors
  if (target.role === "ADMIN" && currentUser.role !== "ADMIN") {
    return forbidden("Only admins can edit an admin account");
  }

  const body = await req.json().catch(() => ({}));
  const parsed = updateUserSchema.safeParse(body);
  if (!parsed.success) return badRequest(firstError(parsed.error));
  const { name, email, password, role } = parsed.data;

  const data = {};
  if (name !== undefined) data.name = name;
  if (email !== undefined) data.email = email;
  if (password) data.password = await hashPassword(password); // empty = keep the current one

  // Changing a role is for admins only
  if (role !== undefined && role !== target.role) {
    if (!can(currentUser.role, "changeRole")) return forbidden("Only admins can change roles");

    // Never leave the app without an admin
    if (target.role === "ADMIN" && (await countAdmins()) <= 1) {
      return badRequest("There must be at least one admin");
    }
    data.role = role;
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

// DELETE a user (admin only)
export async function DELETE(_req, context) {
  const currentUser = await getCurrentUser();
  if (!currentUser) return unauthorized();
  if (!can(currentUser.role, "delete")) return forbidden("Only admins can delete users");

  const id = await getId(context);
  if (id === null) return badRequest("Invalid user id");

  const target = await prisma.user.findUnique({ where: { id }, select: { id: true, role: true } });
  if (!target) return NextResponse.json({ error: "User not found" }, { status: 404 });

  // Never leave the app without an admin
  if (target.role === "ADMIN" && (await countAdmins()) <= 1) {
    return badRequest("You can't delete the last admin");
  }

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
