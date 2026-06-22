import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUserId } from '@/lib/session';
import { sanitizeUser } from '@/lib/auth';

export async function GET() {
  const userId = getCurrentUserId();
  if (!userId) {
    return NextResponse.json({ error: 'Not authenticated.' }, { status: 401 });
  }

  const connections = await prisma.connection.findMany({
    where: { OR: [{ requesterId: userId }, { recipientId: userId }] },
    include: { requester: true, recipient: true },
    orderBy: { createdAt: 'desc' },
  });

  const shaped = connections.map((c) => ({
    id: c.id,
    status: c.status,
    createdAt: c.createdAt,
    direction: c.requesterId === userId ? 'outgoing' : 'incoming',
    otherUser: sanitizeUser(c.requesterId === userId ? c.recipient : c.requester),
  }));

  return NextResponse.json({ connections: shaped });
}

export async function POST(req) {
  const userId = getCurrentUserId();
  if (!userId) {
    return NextResponse.json({ error: 'Not authenticated.' }, { status: 401 });
  }

  const body = await req.json().catch(() => ({}));
  const { recipientId } = body;
  if (!recipientId) {
    return NextResponse.json({ error: 'recipientId is required.' }, { status: 400 });
  }
  if (recipientId === userId) {
    return NextResponse.json({ error: "You can't connect with yourself." }, { status: 400 });
  }

  const existing = await prisma.connection.findFirst({
    where: {
      OR: [
        { requesterId: userId, recipientId },
        { requesterId: recipientId, recipientId: userId },
      ],
    },
  });
  if (existing) {
    return NextResponse.json({ error: 'A connection already exists with this user.', connection: existing }, { status: 409 });
  }

  const connection = await prisma.connection.create({
    data: { requesterId: userId, recipientId, status: 'pending' },
  });

  const me = await prisma.user.findUnique({ where: { id: userId } });
  await prisma.notification.create({
    data: {
      userId: recipientId,
      type: 'connection_request',
      text: `${me.name} wants to connect and study together.`,
      link: '/requests',
    },
  });

  return NextResponse.json({ connection }, { status: 201 });
}
