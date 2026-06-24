import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUserId } from '@/lib/session';
import { sanitizeUser } from '@/lib/auth';

function shapeRoom(room, userId) {
  return {
    id: room.id, name: room.name, course: room.course,
    description: room.description, topic: room.topic,
    isLive: room.isLive, isPremium: room.isPremium,
    maxCapacity: room.maxCapacity, endsAt: room.endsAt, createdAt: room.createdAt,
    host: sanitizeUser(room.host),
    participants: room.participants.map(p => ({ ...sanitizeUser(p.user), isHost: p.isHost })),
    participantCount: room.participants.length,
    isJoined: room.participants.some(p => p.userId === userId),
    isFull: room.participants.length >= room.maxCapacity,
  };
}

export async function GET(_req, { params }) {
  const userId = getCurrentUserId();
  if (!userId) return NextResponse.json({ error: 'Not authenticated.' }, { status: 401 });
  const room = await prisma.studyRoom.findUnique({
    where: { id: params.id },
    include: { host: true, participants: { include: { user: true } } },
  });
  if (!room) return NextResponse.json({ error: 'Room not found.' }, { status: 404 });
  return NextResponse.json({ room: shapeRoom(room, userId) });
}

export async function DELETE(_req, { params }) {
  const userId = getCurrentUserId();
  if (!userId) return NextResponse.json({ error: 'Not authenticated.' }, { status: 401 });
  const room = await prisma.studyRoom.findUnique({ where: { id: params.id } });
  if (!room) return NextResponse.json({ error: 'Room not found.' }, { status: 404 });
  if (room.hostId !== userId) return NextResponse.json({ error: 'Only the host can close this room.' }, { status: 403 });
  await prisma.studyRoom.update({ where: { id: params.id }, data: { isLive: false } });
  return NextResponse.json({ ok: true });
}
