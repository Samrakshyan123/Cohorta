import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUserId } from '@/lib/session';

export async function POST(req, { params }) {
  const userId = getCurrentUserId();
  if (!userId) {
    return NextResponse.json({ error: 'Not authenticated.' }, { status: 401 });
  }

  const membership = await prisma.groupMember.findUnique({
    where: { groupId_userId: { groupId: params.id, userId } },
  });
  if (!membership) {
    return NextResponse.json({ error: 'You are not a member of this group.' }, { status: 403 });
  }

  const body = await req.json().catch(() => ({}));
  const { userId: newUserId } = body;
  if (!newUserId) {
    return NextResponse.json({ error: 'userId is required.' }, { status: 400 });
  }

  const existing = await prisma.groupMember.findUnique({
    where: { groupId_userId: { groupId: params.id, userId: newUserId } },
  });
  if (existing) {
    return NextResponse.json({ error: 'That student is already in the group.' }, { status: 409 });
  }

  const group = await prisma.group.findUnique({ where: { id: params.id } });
  const member = await prisma.groupMember.create({
    data: { groupId: params.id, userId: newUserId },
  });

  await prisma.notification.create({
    data: {
      userId: newUserId,
      type: 'group_invite',
      text: `You were added to "${group.name}".`,
      link: `/groups/${params.id}`,
    },
  });

  return NextResponse.json({ member }, { status: 201 });
}
