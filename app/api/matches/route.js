import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUserId } from '@/lib/session';
import { sanitizeUser } from '@/lib/auth';
import { rankMatches } from '@/lib/matching';

export async function GET() {
  const userId = getCurrentUserId();
  if (!userId) {
    return NextResponse.json({ error: 'Not authenticated.' }, { status: 401 });
  }

  const me = await prisma.user.findUnique({ where: { id: userId } });
  if (!me) {
    return NextResponse.json({ error: 'User not found.' }, { status: 404 });
  }

  const [others, myConnections] = await Promise.all([
    prisma.user.findMany({ where: { id: { not: userId } } }),
    prisma.connection.findMany({
      where: { OR: [{ requesterId: userId }, { recipientId: userId }] },
    }),
  ]);

  const connectionByUserId = new Map();
  for (const c of myConnections) {
    const otherId = c.requesterId === userId ? c.recipientId : c.requesterId;
    connectionByUserId.set(otherId, c);
  }

  const ranked = rankMatches(me, others);
  const usersById = new Map(others.map((u) => [u.id, u]));

  const matches = ranked.map((r) => {
    const conn = connectionByUserId.get(r.userId);
    return {
      ...r,
      user: sanitizeUser(usersById.get(r.userId)),
      connectionStatus: conn ? conn.status : null,
      connectionDirection: conn ? (conn.requesterId === userId ? 'outgoing' : 'incoming') : null,
    };
  });

  return NextResponse.json({ matches });
}
