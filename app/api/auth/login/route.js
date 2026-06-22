import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyPassword, sanitizeUser } from '@/lib/auth';
import { setSessionCookie } from '@/lib/session';

export async function POST(req) {
  const body = await req.json().catch(() => ({}));
  const { email, password } = body;

  if (!email || !password) {
    return NextResponse.json({ error: 'Email and password are required.' }, { status: 400 });
  }

  const user = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });
  if (!user) {
    return NextResponse.json({ error: 'Invalid email or password.' }, { status: 401 });
  }

  const valid = await verifyPassword(password, user.passwordHash);
  if (!valid) {
    return NextResponse.json({ error: 'Invalid email or password.' }, { status: 401 });
  }

  setSessionCookie(user.id);

  return NextResponse.json({ user: sanitizeUser(user) });
}
