import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

type Context = { params: Promise<{ id: string }> };

// READ one user
export async function GET(_req: Request, { params }: Context) {
  const { id } = await params;
  const user = await prisma.user.findUnique({ where: { id: Number(id) } });

  if (!user) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }
  return NextResponse.json(user);
}

// UPDATE a user
export async function PUT(req: Request, { params }: Context) {
  const { id } = await params;
  const { name, email } = await req.json();

  try {
    const user = await prisma.user.update({
      where: { id: Number(id) },
      data: { name, email },
    });
    return NextResponse.json(user);
  } catch {
    return NextResponse.json({ error: "Could not update user" }, { status: 400 });
  }
}

// DELETE a user
export async function DELETE(_req: Request, { params }: Context) {
  const { id } = await params;

  try {
    await prisma.user.delete({ where: { id: Number(id) } });
    return NextResponse.json({ message: "User deleted" });
  } catch {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }
}