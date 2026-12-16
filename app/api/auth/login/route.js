import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { badRequest, verifyPassword } from "@/lib/auth";
import { createSession } from "@/lib/session";
import { firstError, loginSchema } from "@/lib/validation";

export async function POST(req) {
  const body = await req.json().catch(() => ({}));

  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) return badRequest(firstError(parsed.error));
  const { email, password } = parsed.data;

  const user = await prisma.user.findUnique({ where: { email } });
  const passwordMatches = user ? await verifyPassword(password, user.password) : false;

  // Same message for "no such email" and "wrong password" on purpose
  if (!user || !passwordMatches) {
    return NextResponse.json({ error: "Wrong email or password" }, { status: 401 });
  }

  await createSession(user.id);

  return NextResponse.json({ id: user.id, name: user.name, email: user.email, role: user.role });
}
