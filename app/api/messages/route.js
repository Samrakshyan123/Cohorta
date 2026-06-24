import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUserId } from '@/lib/session';
import { sanitizeUser } from '@/lib/auth';

export async function GET() {
  const userId = getCurrentUserId();
  if (!userId) return NextResponse.json({ error: 'Not authenticated.' }, { status: 401 });

  // Get all DMs involving me, grouped by the other person
  const dms = await prisma.directMessage.findMany({
    where: { OR: [{ senderId: userId }, { recipientId: userId }] },
    include: { sender: true, recipient: true },
    orderBy: { createdAt: 'desc' },
  });

  // Build conversation list: one entry per other user, with last message + unread count
  const convMap = new Map();
  for (const dm of dms) {
    const otherId = dm.senderId === userId ? dm.recipientId : dm.senderId;
    const other = dm.senderId === userId ? dm.recipient : dm.sender;
    if (!convMap.has(otherId)) {
      convMap.set(otherId, {
        user: sanitizeUser(other),
        lastMessage: dm,
        unreadCount: (!dm.read && dm.recipientId === userId) ? 1 : 0,
      });
    } else {
      const conv = convMap.get(otherId);
      if (!dm.read && dm.recipientId === userId) conv.unreadCount++;
    }
  }

  return NextResponse.json({ conversations: Array.from(convMap.values()) });
}
