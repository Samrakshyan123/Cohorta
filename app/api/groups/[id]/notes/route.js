import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUserId } from '@/lib/session';

async function assertMember(groupId, userId) {
  const membership = await prisma.groupMember.findUnique({
    where: { groupId_userId: { groupId, userId } },
  });
  return !!membership;
}

export async function GET(_req, { params }) {
  const userId = getCurrentUserId();
  if (!userId) {
    return NextResponse.json({ error: 'Not authenticated.' }, { status: 401 });
  }
  if (!(await assertMember(params.id, userId))) {
    return NextResponse.json({ error: 'You are not a member of this group.' }, { status: 403 });
  }
  const group = await prisma.group.findUnique({ where: { id: params.id }, select: { notes: true } });
  return NextResponse.json({ notes: group?.notes || '' });
}

export async function PUT(req, { params }) {
  const userId = getCurrentUserId();
  if (!userId) {
    return NextResponse.json({ error: 'Not authenticated.' }, { status: 401 });
  }
  if (!(await assertMember(params.id, userId))) {
    return NextResponse.json({ error: 'You are not a member of this group.' }, { status: 403 });
  }
  const body = await req.json().catch(() => ({}));
  const notes = typeof body.notes === 'string' ? body.notes : '';
  const updated = await prisma.group.update({ where: { id: params.id }, data: { notes } });
  return NextResponse.json({ notes: updated.notes });
}
