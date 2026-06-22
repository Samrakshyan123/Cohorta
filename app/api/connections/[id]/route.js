import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUserId } from '@/lib/session';

export async function PATCH(req, { params }) {
  const userId = getCurrentUserId();
  if (!userId) {
    return NextResponse.json({ error: 'Not authenticated.' }, { status: 401 });
  }

  const body = await req.json().catch(() => ({}));
  const { status } = body;
  if (!['accepted', 'rejected'].includes(status)) {
    return NextResponse.json({ error: "status must be 'accepted' or 'rejected'." }, { status: 400 });
  }

  const connection = await prisma.connection.findUnique({ where: { id: params.id } });
  if (!connection) {
    return NextResponse.json({ error: 'Connection not found.' }, { status: 404 });
  }
  if (connection.recipientId !== userId) {
    return NextResponse.json({ error: 'Only the recipient can respond to this request.' }, { status: 403 });
  }

  const updated = await prisma.connection.update({
    where: { id: params.id },
    data: { status, respondedAt: new Date() },
  });

  if (status === 'accepted') {
    const me = await prisma.user.findUnique({ where: { id: userId } });
    await prisma.notification.create({
      data: {
        userId: connection.requesterId,
        type: 'connection_accepted',
        text: `${me.name} accepted your connection request.`,
        link: '/matches',
      },
    });
  }

  return NextResponse.json({ connection: updated });
}
