import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUserId } from '@/lib/session';
import { rankMatches } from '@/lib/matching';
import { COURSES } from '@/lib/catalog';

// This assistant is intentionally NOT a call to an external LLM — it's a
// small intent classifier + data lookups, so the feature works out of the
// box with zero API keys. Swap `answer()` for a real model call later by
// posting `message` + retrieved context to your provider of choice.

function findCourseMention(text) {
  const upper = text.toUpperCase();
  return COURSES.find((c) => upper.includes(c.code.toUpperCase()));
}

async function answer(message, userId) {
  const text = message.toLowerCase();
  const me = await prisma.user.findUnique({ where: { id: userId } });

  if (/\b(match|partner|study with|who should i)\b/.test(text)) {
    const others = await prisma.user.findMany({ where: { id: { not: userId } } });
    const ranked = rankMatches(me, others).slice(0, 3);
    const byId = Object.fromEntries(others.map((u) => [u.id, u]));
    if (!ranked.length) {
      return { reply: "I don't have any other students to match you with yet." };
    }
    const lines = ranked.map((r, i) => {
      const u = byId[r.userId];
      return `${i + 1}. ${u.name} — ${r.score}% match${r.sharedCourses.length ? ` (shares ${r.sharedCourses.join(', ')})` : ''}`;
    });
    return {
      reply: `Here are your top matches right now:\n${lines.join('\n')}\n\nWant me to open your full Matches page?`,
      action: { type: 'navigate', href: '/matches' },
    };
  }

  const course = findCourseMention(message);
  if (course) {
    const others = await prisma.user.findMany({ where: { id: { not: userId } } });
    const inCourse = others.filter((u) => JSON.parse(u.courses || '[]').includes(course.code));
    if (!inCourse.length) {
      return { reply: `No one else is taking ${course.code} yet — check back soon, or invite a classmate to join Cohorta.` };
    }
    return {
      reply: `${inCourse.length} student${inCourse.length === 1 ? '' : 's'} in ${course.code} (${course.name}): ${inCourse.map((u) => u.name).join(', ')}.`,
      action: { type: 'navigate', href: '/matches' },
    };
  }

  if (/\b(session|schedule|next meeting|when.*meet)\b/.test(text)) {
    const session = await prisma.session.findFirst({
      where: { group: { members: { some: { userId } } }, date: { gte: new Date() } },
      include: { group: true },
      orderBy: { date: 'asc' },
    });
    if (!session) {
      return { reply: "You don't have any upcoming sessions scheduled. Head to Schedule to set one up." };
    }
    const when = new Date(session.date).toLocaleString('en-US', {
      weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit',
    });
    return {
      reply: `Your next session is "${session.title}" with ${session.group.name} on ${when}${session.location ? ` at ${session.location}` : ''}.`,
      action: { type: 'navigate', href: '/schedule' },
    };
  }

  if (/\b(notification|unread|inbox)\b/.test(text)) {
    const count = await prisma.notification.count({ where: { userId, read: false } });
    return { reply: count ? `You have ${count} unread notification${count === 1 ? '' : 's'}.` : "You're all caught up — no unread notifications." };
  }

  if (/\b(request|pending|invite)\b/.test(text)) {
    const pending = await prisma.connection.count({ where: { recipientId: userId, status: 'pending' } });
    return {
      reply: pending ? `You have ${pending} pending connection request${pending === 1 ? '' : 's'} waiting on you.` : 'No pending connection requests right now.',
      action: { type: 'navigate', href: '/requests' },
    };
  }

  if (/\b(group|create a group)\b/.test(text)) {
    const groupCount = await prisma.groupMember.count({ where: { userId } });
    return {
      reply: `You're in ${groupCount} group${groupCount === 1 ? '' : 's'}. Head to Groups to create a new one or open an existing one.`,
      action: { type: 'navigate', href: '/groups' },
    };
  }

  if (/\b(hi|hello|hey)\b/.test(text)) {
    return { reply: `Hey ${me.name.split(' ')[0]}! Ask me about matches, your next session, unread notifications, or pending requests.` };
  }

  return {
    reply: "I can help with: finding study matches, checking who's in a course (mention a course code like \"CS 2110\"), your next session, unread notifications, and pending connection requests. What would you like to know?",
  };
}

export async function POST(req) {
  const userId = getCurrentUserId();
  if (!userId) {
    return NextResponse.json({ error: 'Not authenticated.' }, { status: 401 });
  }
  const body = await req.json().catch(() => ({}));
  const message = (body.message || '').trim();
  if (!message) {
    return NextResponse.json({ error: 'message is required.' }, { status: 400 });
  }
  const result = await answer(message, userId);
  return NextResponse.json(result);
}
