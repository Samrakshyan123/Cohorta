import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUserId } from '@/lib/session';

export async function PATCH(req, { params }) {
  const userId = getCurrentUserId();
  if (!userId) {
    return NextResponse.json({ error: 'Not authenticated.' }, { status: 401 });
  }
  const notification = await prisma.notification.findUnique({ where: { id: params.id } });
  if (!notification || notification.userId !== userId) {
    return NextResponse.json({ error: 'Notification not found.' }, { status: 404 });
  }
  const updated = await prisma.notification.update({ where: { id: params.id }, data: { read: true } });
  return NextResponse.json({ notification: updated });
}
