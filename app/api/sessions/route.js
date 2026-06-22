import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUserId } from '@/lib/session';

export async function GET() {
  const userId = getCurrentUserId();
  if (!userId) {
    return NextResponse.json({ error: 'Not authenticated.' }, { status: 401 });
  }

  const sessions = await prisma.session.findMany({
    where: { group: { members: { some: { userId } } } },
    include: { group: true },
    orderBy: { date: 'asc' },
  });

  const shaped = sessions.map((s) => ({
    id: s.id,
    title: s.title,
    date: s.date,
    location: s.location,
    link: s.link,
    groupId: s.groupId,
    groupName: s.group.name,
    groupColor: s.group.color,
  }));

  return NextResponse.json({ sessions: shaped });
}

export async function POST(req) {
  const userId = getCurrentUserId();
  if (!userId) {
    return NextResponse.json({ error: 'Not authenticated.' }, { status: 401 });
  }

  const body = await req.json().catch(() => ({}));
  const { groupId, title, date, location, link } = body;
  if (!groupId || !title || !date) {
    return NextResponse.json({ error: 'groupId, title, and date are required.' }, { status: 400 });
  }

  const membership = await prisma.groupMember.findUnique({
    where: { groupId_userId: { groupId, userId } },
  });
  if (!membership) {
    return NextResponse.json({ error: 'You are not a member of this group.' }, { status: 403 });
  }

  const session = await prisma.session.create({
    data: { groupId, title, date: new Date(date), location, link },
    include: { group: true },
  });

  const otherMembers = await prisma.groupMember.findMany({
    where: { groupId, userId: { not: userId } },
  });
  await prisma.notification.createMany({
    data: otherMembers.map((m) => ({
      userId: m.userId,
      type: 'session_reminder',
      text: `New session "${title}" scheduled for ${session.group.name}.`,
      link: `/groups/${groupId}`,
    })),
  });

  return NextResponse.json(
    {
      session: {
        id: session.id,
        title: session.title,
        date: session.date,
        location: session.location,
        link: session.link,
        groupId: session.groupId,
        groupName: session.group.name,
        groupColor: session.group.color,
      },
    },
    { status: 201 }
  );
}
