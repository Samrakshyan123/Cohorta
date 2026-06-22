import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUserId } from '@/lib/session';
import { sanitizeUser } from '@/lib/auth';

export async function GET(_req, { params }) {
  const userId = getCurrentUserId();
  if (!userId) {
    return NextResponse.json({ error: 'Not authenticated.' }, { status: 401 });
  }

  const group = await prisma.group.findUnique({
    where: { id: params.id },
    include: {
      members: { include: { user: true } },
      sessions: { orderBy: { date: 'asc' } },
    },
  });
  if (!group) {
    return NextResponse.json({ error: 'Group not found.' }, { status: 404 });
  }
  if (!group.members.some((m) => m.userId === userId)) {
    return NextResponse.json({ error: 'You are not a member of this group.' }, { status: 403 });
  }

  return NextResponse.json({
    group: {
      id: group.id,
      name: group.name,
      course: group.course,
      color: group.color,
      notes: group.notes,
      sessions: group.sessions,
      members: group.members.map((m) => ({
        ...sanitizeUser(m.user),
        role: m.role,
        attendance: m.attendance,
        joinedAt: m.joinedAt,
      })),
    },
  });
}
