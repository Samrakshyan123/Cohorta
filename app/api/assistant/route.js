import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUserId } from '@/lib/session';
import { rankMatches } from '@/lib/matching';
import { COURSES } from '@/lib/catalog';

function findCourseMention(text){
  const upper=text.toUpperCase();
  return COURSES.find(c=>upper.includes(c.code.toUpperCase()));
}

async function answer(message,userId){
  const text=message.toLowerCase();
  const me=await prisma.user.findUnique({where:{id:userId}});

  // ── Matches ──
  if(/\b(match|partner|study with|who should i|recommend|best match)\b/.test(text)){
    const others=await prisma.user.findMany({where:{id:{not:userId}}});
    const ranked=rankMatches(me,others).slice(0,3);
    const byId=Object.fromEntries(others.map(u=>[u.id,u]));
    if(!ranked.length)return{reply:"No other students to match with yet."};
    const lines=ranked.map((r,i)=>{const u=byId[r.userId];return`${i+1}. ${u.name} — ${r.score}% match${r.sharedCourses.length?` (shares ${r.sharedCourses.join(', ')})`:''}.`;});
    return{reply:`Your top matches right now:\n${lines.join('\n')}\n\nOpening matches page…`,action:{type:'navigate',href:'/matches'}};
  }

  // ── Course lookup ──
  const course=findCourseMention(message);
  if(course){
    const others=await prisma.user.findMany({where:{id:{not:userId}}});
    const inCourse=others.filter(u=>JSON.parse(u.courses||'[]').includes(course.code));
    if(!inCourse.length)return{reply:`Nobody else is in ${course.code} yet. Invite a classmate!`};
    return{reply:`${inCourse.length} student${inCourse.length===1?'':'s'} in ${course.code}: ${inCourse.map(u=>u.name).join(', ')}.`,action:{type:'navigate',href:'/matches'}};
  }

  // ── Live rooms ──
  if(/\b(room|live|session.*live|join.*room|who.*studying)\b/.test(text)){
    const rooms=await prisma.studyRoom.findMany({where:{isLive:true},include:{participants:true},take:5});
    if(!rooms.length)return{reply:"No live rooms right now. Start one from the Rooms page!"};
    const lines=rooms.map(r=>`• ${r.name} (${r.course}) — ${r.participants.length}/${r.maxCapacity} people`);
    return{reply:`${rooms.length} room${rooms.length===1?'':'s'} live now:\n${lines.join('\n')}`,action:{type:'navigate',href:'/rooms'}};
  }

  // ── DMs / messages ──
  if(/\b(message|dm|unread message|inbox)\b/.test(text)){
    const unread=await prisma.directMessage.count({where:{recipientId:userId,read:false}});
    return{reply:unread?`You have ${unread} unread direct message${unread===1?'':'s'}.`:"No unread DMs — you're all caught up!",action:{type:'navigate',href:'/messages'}};
  }

  // ── Next session ──
  if(/\b(session|schedule|next meeting|when.*meet)\b/.test(text)){
    const session=await prisma.session.findFirst({
      where:{group:{members:{some:{userId}}},date:{gte:new Date()}},
      include:{group:true},orderBy:{date:'asc'},
    });
    if(!session)return{reply:"No upcoming sessions. Head to Schedule to set one up.",action:{type:'navigate',href:'/schedule'}};
    const when=new Date(session.date).toLocaleString('en-US',{weekday:'short',month:'short',day:'numeric',hour:'numeric',minute:'2-digit'});
    return{reply:`Next: "${session.title}" with ${session.group.name} on ${when}${session.location?` at ${session.location}`:''}. See you there!`,action:{type:'navigate',href:'/schedule'}};
  }

  // ── Notifications ──
  if(/\b(notification|unread|alert)\b/.test(text)){
    const count=await prisma.notification.count({where:{userId,read:false}});
    return{reply:count?`You have ${count} unread notification${count===1?'':'s'}.`:"You're all caught up — no unread notifications 🎉"};
  }

  // ── Connection requests ──
  if(/\b(request|pending|invite|inbox)\b/.test(text)){
    const pending=await prisma.connection.count({where:{recipientId:userId,status:'pending'}});
    return{reply:pending?`You have ${pending} pending connection request${pending===1?'':'s'} waiting.`:"No pending requests right now.",action:{type:'navigate',href:'/requests'}};
  }

  // ── Groups ──
  if(/\b(group|my group)\b/.test(text)){
    const count=await prisma.groupMember.count({where:{userId}});
    return{reply:`You're in ${count} group${count===1?'':'s'}.`,action:{type:'navigate',href:'/groups'}};
  }

  // ── Streak / stats ──
  if(/\b(streak|stats|progress|session count)\b/.test(text)){
    return{reply:`You have a ${me.streak}-day streak and ${me.totalSessions} total sessions logged. Keep it up! 🔥`};
  }

  // ── Premium ──
  if(/\b(premium|pro|upgrade|plan)\b/.test(text)){
    return{reply:me.isPremium?`You're on Cohorta ${me.premiumPlan==='team'?'Team':'Pro'} — all features unlocked! ✦`:"You're on the free plan. Cohorta Pro unlocks advanced matching, unlimited groups, premium rooms, and more.",action:{type:'navigate',href:'/premium'}};
  }

  // ── Greeting ──
  if(/\b(hi|hello|hey|what can you do)\b/.test(text)){
    return{reply:`Hey ${me.name.split(' ')[0]}! I can help with:\n• Finding study matches\n• Who's in a course (e.g. "CS 2110")\n• Live rooms right now\n• Your next session\n• Unread messages & notifications\n• Pending connection requests\n• Your streak & stats\n\nWhat do you need?`};
  }

  return{reply:"Try asking about: matches, a course code like \"CS 2110\", live rooms, your next session, unread DMs, pending requests, or your streak."};
}

export async function POST(req){
  const userId=getCurrentUserId();
  if(!userId)return NextResponse.json({error:'Not authenticated.'},{status:401});
  const body=await req.json().catch(()=>({}));
  const message=(body.message||'').trim();
  if(!message)return NextResponse.json({error:'message is required.'},{status:400});
  const result=await answer(message,userId);
  return NextResponse.json(result);
}
