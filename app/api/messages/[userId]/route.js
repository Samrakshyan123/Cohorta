import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUserId } from '@/lib/session';
import { sanitizeUser } from '@/lib/auth';

export async function GET(req, { params }) {
  const userId = getCurrentUserId();
  if (!userId) return NextResponse.json({ error: 'Not authenticated.' }, { status: 401 });

  const otherId = params.userId;
  const { searchParams } = new URL(req.url);
  const after = searchParams.get('after');

  // Mark incoming as read
  await prisma.directMessage.updateMany({
    where: { senderId: otherId, recipientId: userId, read: false },
    data: { read: true },
  });

  const messages = await prisma.directMessage.findMany({
    where: {
      OR: [
        { senderId: userId, recipientId: otherId },
        { senderId: otherId, recipientId: userId },
      ],
      ...(after ? { createdAt: { gt: new Date(after) } } : {}),
    },
    include: { sender: true },
    orderBy: { createdAt: 'asc' },
    take: 100,
  });

  const other = await prisma.user.findUnique({ where: { id: otherId } });

  return NextResponse.json({
    messages: messages.map(m => ({
      id: m.id,
      text: m.text,
      createdAt: m.createdAt,
      self: m.senderId === userId,
      authorName: m.sender.name,
    })),
    other: sanitizeUser(other),
  });
}

export async function POST(req, { params }) {
  const userId = getCurrentUserId();
  if (!userId) return NextResponse.json({ error: 'Not authenticated.' }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  const text = (body.text || '').trim();
  if (!text) return NextResponse.json({ error: 'Message text required.' }, { status: 400 });

  const message = await prisma.directMessage.create({
    data: { senderId: userId, recipientId: params.userId, text },
    include: { sender: true },
  });

  // Notification for recipient
  const me = await prisma.user.findUnique({ where: { id: userId } });
  await prisma.notification.create({
    data: {
      userId: params.userId,
      type: 'message',
      text: `${me.name} sent you a message.`,
      link: `/messages/${userId}`,
    },
  });

  return NextResponse.json({
    message: { id: message.id, text: message.text, createdAt: message.createdAt, self: true, authorName: message.sender.name },
  }, { status: 201 });
}
