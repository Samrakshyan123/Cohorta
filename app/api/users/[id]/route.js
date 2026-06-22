import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { sanitizeUser } from '@/lib/auth';

export async function GET(_req, { params }) {
  const user = await prisma.user.findUnique({ where: { id: params.id } });
  if (!user) {
    return NextResponse.json({ error: 'User not found.' }, { status: 404 });
  }
  return NextResponse.json({ user: sanitizeUser(user) });
}
