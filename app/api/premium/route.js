import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUserId } from '@/lib/session';
import { sanitizeUser } from '@/lib/auth';

export async function POST(req) {
  const userId = getCurrentUserId();
  if (!userId) return NextResponse.json({ error: 'Not authenticated.' }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  const { plan } = body;
  if (!['pro', 'team'].includes(plan)) return NextResponse.json({ error: "plan must be 'pro' or 'team'." }, { status: 400 });

  const updated = await prisma.user.update({
    where: { id: userId },
    data: { isPremium: true, premiumPlan: plan, premiumSince: new Date() },
  });

  await prisma.notification.create({
    data: {
      userId,
      type: 'premium',
      text: `Welcome to Cohorta ${plan === 'pro' ? 'Pro' : 'Team'}! All premium features are now unlocked.`,
      link: '/dashboard',
    },
  });

  return NextResponse.json({ user: sanitizeUser(updated) });
}

export async function DELETE() {
  const userId = getCurrentUserId();
  if (!userId) return NextResponse.json({ error: 'Not authenticated.' }, { status: 401 });
  const updated = await prisma.user.update({
    where: { id: userId },
    data: { isPremium: false, premiumPlan: null, premiumSince: null },
  });
  return NextResponse.json({ user: sanitizeUser(updated) });
}
