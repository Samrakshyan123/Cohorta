import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUserId } from '@/lib/session';
import { sanitizeUser } from '@/lib/auth';

async function shapeGroup(group, userId) {
  const nextSession = await prisma.session.findFirst({
    where: { groupId: group.id, date: { gte: new Date() } },
    orderBy: { date: 'asc' },
  });
  return {
    id: group.id,
    name: group.name,
    course: group.course,
    color: group.color,
    memberCount: group.members.length,
    members: group.members.map((m) => ({
      ...sanitizeUser(m.user),
      role: m.role,
      attendance: m.attendance,
      joinedAt: m.joinedAt,
    })),
    isMember: group.members.some((m) => m.userId === userId),
    nextSession,
  };
}

export async function GET() {
  const userId = getCurrentUserId();
  if (!userId) {
    return NextResponse.json({ error: 'Not authenticated.' }, { status: 401 });
  }

  const groups = await prisma.group.findMany({
    where: { members: { some: { userId } } },
    include: { members: { include: { user: true } } },
    orderBy: { createdAt: 'desc' },
  });

  const shaped = await Promise.all(groups.map((g) => shapeGroup(g, userId)));
  return NextResponse.json({ groups: shaped });
}

export async function POST(req) {
  const userId = getCurrentUserId();
  if (!userId) {
    return NextResponse.json({ error: 'Not authenticated.' }, { status: 401 });
  }

  const body = await req.json().catch(() => ({}));
  const { name, course, color, memberIds = [] } = body;
  if (!name || !course) {
    return NextResponse.json({ error: 'name and course are required.' }, { status: 400 });
  }

  const uniqueMemberIds = Array.from(new Set([userId, ...memberIds]));

  const group = await prisma.group.create({
    data: {
      name,
      course,
      color: color || 'violet',
      members: {
        create: uniqueMemberIds.map((id) => ({
          userId: id,
          role: id === userId ? 'owner' : 'member',
        })),
      },
      messages: {
        create: [
          {
            authorName: 'Cohorta',
            text: `Welcome to ${name}! Say hi and introduce yourselves.`,
          },
        ],
      },
    },
    include: { members: { include: { user: true } } },
  });

  await prisma.notification.createMany({
    data: uniqueMemberIds
      .filter((id) => id !== userId)
      .map((id) => ({
        userId: id,
        type: 'group_invite',
        text: `You were added to "${name}".`,
        link: `/groups/${group.id}`,
      })),
  });

  const shaped = await shapeGroup(group, userId);
  return NextResponse.json({ group: shaped }, { status: 201 });
}
