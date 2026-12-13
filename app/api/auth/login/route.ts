import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { normalizeEmail, verifyPassword } from "@/lib/auth";
import { createSession } from "@/lib/session";

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const email = normalizeEmail(body.email);
  const password = typeof body.password === "string" ? body.password : "";

  const user = email ? await prisma.user.findUnique({ where: { email } }) : null;
  const passwordMatches = user ? await verifyPassword(password, user.password) : false;

  // Same message for "no such email" and "wrong password" on purpose
  if (!user || !passwordMatches) {
    return NextResponse.json({ error: "Wrong email or password" }, { status: 401 });
  }

  await createSession(user.id);

  return NextResponse.json({ id: user.id, name: user.name, email: user.email });
}
