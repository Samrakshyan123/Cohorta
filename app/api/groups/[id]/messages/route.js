import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUserId } from '@/lib/session';

async function assertMember(groupId, userId) {
  const membership = await prisma.groupMember.findUnique({
    where: { groupId_userId: { groupId, userId } },
  });
  return !!membership;
}

export async function GET(req, { params }) {
  const userId = getCurrentUserId();
  if (!userId) {
    return NextResponse.json({ error: 'Not authenticated.' }, { status: 401 });
  }
  if (!(await assertMember(params.id, userId))) {
    return NextResponse.json({ error: 'You are not a member of this group.' }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const after = searchParams.get('after');

  const messages = await prisma.message.findMany({
    where: {
      groupId: params.id,
      ...(after ? { createdAt: { gt: new Date(after) } } : {}),
    },
    include: { user: true },
    orderBy: { createdAt: 'asc' },
  });

  const shaped = messages.map((m) => ({
    id: m.id,
    text: m.text,
    createdAt: m.createdAt,
    authorName: m.user?.name || m.authorName || 'Cohorta',
    authorId: m.userId,
    self: m.userId === userId,
  }));

  return NextResponse.json({ messages: shaped });
}

export async function POST(req, { params }) {
  const userId = getCurrentUserId();
  if (!userId) {
    return NextResponse.json({ error: 'Not authenticated.' }, { status: 401 });
  }
  if (!(await assertMember(params.id, userId))) {
    return NextResponse.json({ error: 'You are not a member of this group.' }, { status: 403 });
  }

  const body = await req.json().catch(() => ({}));
  const text = (body.text || '').trim();
  if (!text) {
    return NextResponse.json({ error: 'Message text is required.' }, { status: 400 });
  }

  const message = await prisma.message.create({
    data: { groupId: params.id, userId, text },
    include: { user: true },
  });

  return NextResponse.json({
    message: {
      id: message.id,
      text: message.text,
      createdAt: message.createdAt,
      authorName: message.user?.name,
      authorId: message.userId,
      self: true,
    },
  }, { status: 201 });
}
