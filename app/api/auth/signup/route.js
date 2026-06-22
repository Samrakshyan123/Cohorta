import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { hashPassword, sanitizeUser } from '@/lib/auth';
import { setSessionCookie } from '@/lib/session';

export async function POST(req) {
  const body = await req.json().catch(() => ({}));
  const { name, email, password } = body;

  if (!name || !email || !password) {
    return NextResponse.json({ error: 'Name, email, and password are required.' }, { status: 400 });
  }
  if (password.length < 6) {
    return NextResponse.json({ error: 'Password must be at least 6 characters.' }, { status: 400 });
  }

  const existing = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });
  if (existing) {
    return NextResponse.json({ error: 'An account with that email already exists.' }, { status: 409 });
  }

  const passwordHash = await hashPassword(password);
  const user = await prisma.user.create({
    data: {
      name,
      email: email.toLowerCase(),
      passwordHash,
    },
  });

  setSessionCookie(user.id);

  return NextResponse.json({ user: sanitizeUser(user) }, { status: 201 });
}
