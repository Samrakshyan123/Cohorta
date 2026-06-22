import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUserId } from '@/lib/session';
import { sanitizeUser, hashPassword, verifyPassword } from '@/lib/auth';

const ALLOWED_FIELDS = [
  'name',
  'major',
  'year',
  'avatarColor',
  'learningStyle',
  'intensity',
  'goal',
  'bio',
  'onboarded',
];

export async function PATCH(req) {
  const userId = getCurrentUserId();
  if (!userId) {
    return NextResponse.json({ error: 'Not authenticated.' }, { status: 401 });
  }

  const body = await req.json().catch(() => ({}));
  const data = {};

  for (const field of ALLOWED_FIELDS) {
    if (field in body) data[field] = body[field];
  }
  if (Array.isArray(body.courses)) {
    data.courses = JSON.stringify(body.courses);
  }
  if (body.availability && typeof body.availability === 'object') {
    data.availability = JSON.stringify(body.availability);
  }

  // Password change is handled separately and requires the current password.
  if (body.newPassword) {
    if (!body.currentPassword) {
      return NextResponse.json({ error: 'Current password is required to set a new one.' }, { status: 400 });
    }
    const user = await prisma.user.findUnique({ where: { id: userId } });
    const valid = await verifyPassword(body.currentPassword, user.passwordHash);
    if (!valid) {
      return NextResponse.json({ error: 'Current password is incorrect.' }, { status: 401 });
    }
    if (body.newPassword.length < 6) {
      return NextResponse.json({ error: 'New password must be at least 6 characters.' }, { status: 400 });
    }
    data.passwordHash = await hashPassword(body.newPassword);
  }

  const updated = await prisma.user.update({ where: { id: userId }, data });
  return NextResponse.json({ user: sanitizeUser(updated) });
}
