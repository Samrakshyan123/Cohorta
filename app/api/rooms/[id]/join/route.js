import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUserId } from '@/lib/session';

export async function POST(_req, { params }) {
  const userId = getCurrentUserId();
  if (!userId) return NextResponse.json({ error: 'Not authenticated.' }, { status: 401 });

  const room = await prisma.studyRoom.findUnique({
    where: { id: params.id },
    include: { participants: true },
  });
  if (!room || !room.isLive) return NextResponse.json({ error: 'Room not found or no longer live.' }, { status: 404 });
  if (room.isPremium) {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user.isPremium) return NextResponse.json({ error: 'This room requires a Premium plan.', premiumRequired: true }, { status: 403 });
  }
  if (room.participants.length >= room.maxCapacity) return NextResponse.json({ error: 'Room is full.' }, { status: 409 });

  await prisma.roomParticipant.upsert({
    where: { roomId_userId: { roomId: params.id, userId } },
    create: { roomId: params.id, userId },
    update: {},
  });

  return NextResponse.json({ ok: true });
}
