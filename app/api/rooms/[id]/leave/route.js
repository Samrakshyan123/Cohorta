import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUserId } from '@/lib/session';

export async function POST(_req, { params }) {
  const userId = getCurrentUserId();
  if (!userId) return NextResponse.json({ error: 'Not authenticated.' }, { status: 401 });
  await prisma.roomParticipant.deleteMany({ where: { roomId: params.id, userId } });
  return NextResponse.json({ ok: true });
}
