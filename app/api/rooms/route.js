import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUserId } from '@/lib/session';
import { sanitizeUser } from '@/lib/auth';

function shapeRoom(room, userId) {
  return {
    id: room.id,
    name: room.name,
    course: room.course,
    description: room.description,
    topic: room.topic,
    isLive: room.isLive,
    isPremium: room.isPremium,
    maxCapacity: room.maxCapacity,
    endsAt: room.endsAt,
    createdAt: room.createdAt,
    host: sanitizeUser(room.host),
    participants: room.participants.map(p => ({ ...sanitizeUser(p.user), isHost: p.isHost })),
    participantCount: room.participants.length,
    isJoined: room.participants.some(p => p.userId === userId),
    isFull: room.participants.length >= room.maxCapacity,
  };
}

export async function GET(req) {
  const userId = getCurrentUserId();
  if (!userId) return NextResponse.json({ error: 'Not authenticated.' }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const course = searchParams.get('course');

  const rooms = await prisma.studyRoom.findMany({
    where: { isLive: true, ...(course ? { course } : {}) },
    include: { host: true, participants: { include: { user: true } } },
    orderBy: { createdAt: 'desc' },
  });

  return NextResponse.json({ rooms: rooms.map(r => shapeRoom(r, userId)) });
}

export async function POST(req) {
  const userId = getCurrentUserId();
  if (!userId) return NextResponse.json({ error: 'Not authenticated.' }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  const { name, course, description, topic, maxCapacity, isPremium, durationMinutes } = body;

  if (!name || !course) return NextResponse.json({ error: 'name and course are required.' }, { status: 400 });

  // Premium rooms can only be created by premium users
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (isPremium && !user.isPremium) {
    return NextResponse.json({ error: 'Premium rooms require a Pro or Team plan.', premiumRequired: true }, { status: 403 });
  }

  const endsAt = new Date(Date.now() + (durationMinutes || 90) * 60 * 1000);

  const room = await prisma.studyRoom.create({
    data: {
      name, course, description, topic,
      hostId: userId,
      maxCapacity: Math.min(maxCapacity || 10, user.isPremium ? 50 : 10),
      isPremium: !!isPremium,
      endsAt,
      participants: { create: [{ userId, isHost: true }] },
    },
    include: { host: true, participants: { include: { user: true } } },
  });

  return NextResponse.json({ room: shapeRoom(room, userId) }, { status: 201 });
}
