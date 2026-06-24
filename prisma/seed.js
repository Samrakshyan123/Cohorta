const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const prisma = new PrismaClient();

const STUDENTS = [
  { name:'Maya Chen',    email:'maya@cohorta.dev',   major:'Computer Science', year:'Junior',   avatarColor:'violet',
    courses:['CS 2110','CS 3300','STAT 2510'],
    availability:{Mon:['evening'],Tue:['afternoon','evening'],Wed:['evening'],Thu:['afternoon'],Sun:['afternoon','evening']},
    learningStyle:'visual', intensity:'balanced', goal:'examPrep',
    bio:'CS junior who turns algorithms into whiteboard doodles.', isPremium:true, premiumPlan:'pro' },
  { name:'Jordan Patel', email:'jordan@cohorta.dev', major:'Computer Science', year:'Senior',   avatarColor:'cyan',
    courses:['CS 2110','CS 4780'],
    availability:{Mon:['evening'],Wed:['evening'],Thu:['evening'],Sat:['morning','afternoon']},
    learningStyle:'handsOn', intensity:'intense', goal:'deepUnderstanding',
    bio:'ML enthusiast, always down for a late-night debugging session.' },
  { name:'Sam Rivera',   email:'sam@cohorta.dev',    major:'Mathematics',      year:'Sophomore',avatarColor:'pink',
    courses:['MATH 2326','MATH 3100','STAT 2510'],
    availability:{Tue:['morning'],Wed:['morning','afternoon'],Fri:['afternoon'],Sun:['afternoon']},
    learningStyle:'verbal', intensity:'balanced', goal:'homework',
    bio:'Math sophomore — happiest mid-proof with a whiteboard marker.' },
  { name:'Priya Nair',   email:'priya@cohorta.dev',  major:'Mathematics',      year:'Junior',   avatarColor:'amber',
    courses:['MATH 2326','PHYS 2010'],
    availability:{Mon:['afternoon'],Thu:['afternoon','evening'],Sat:['morning']},
    learningStyle:'visual', intensity:'light', goal:'accountability',
    bio:'Looking for a steady study buddy to keep both of us on track.' },
  { name:'Diego Alvarez',email:'diego@cohorta.dev',  major:'Biology',          year:'Sophomore',avatarColor:'cyan',
    courses:['BIO 2200','CHEM 1100'],
    availability:{Mon:['morning'],Tue:['morning','afternoon'],Thu:['morning'],Sun:['evening']},
    learningStyle:'handsOn', intensity:'balanced', goal:'examPrep',
    bio:'Pre-med, lives in the library during exam season.' },
  { name:'Olivia Kim',   email:'olivia@cohorta.dev', major:'Biology',          year:'Senior',   avatarColor:'violet',
    courses:['BIO 2200','CHEM 1100','STAT 2510'],
    availability:{Wed:['morning'],Thu:['morning'],Fri:['morning','afternoon']},
    learningStyle:'group', intensity:'intense', goal:'deepUnderstanding',
    bio:'Senior thesis on cell signaling. Loves teaching what she just learned.', isPremium:true, premiumPlan:'pro' },
  { name:'Ethan Brooks',email:'ethan@cohorta.dev',   major:'History',          year:'Freshman', avatarColor:'amber',
    courses:['HIST 1332','ENG 2100'],
    availability:{Mon:['evening'],Tue:['evening'],Sat:['afternoon','evening']},
    learningStyle:'verbal', intensity:'light', goal:'homework',
    bio:'First-year, still figuring out how college studying works.' },
  { name:'Aisha Bello',  email:'aisha@cohorta.dev',  major:'Economics',        year:'Junior',   avatarColor:'pink',
    courses:['ECON 2010','ACCT 2301','STAT 2510'],
    availability:{Tue:['evening'],Wed:['evening'],Fri:['evening'],Sun:['morning']},
    learningStyle:'group', intensity:'balanced', goal:'examPrep',
    bio:'Econ junior building a study group that actually meets every week.', isPremium:true, premiumPlan:'team' },
  { name:'Noah Williams',email:'noah@cohorta.dev',   major:'Psychology',       year:'Sophomore',avatarColor:'cyan',
    courses:['PSYC 1010','ENG 2100'],
    availability:{Mon:['afternoon'],Wed:['afternoon'],Fri:['afternoon']},
    learningStyle:'visual', intensity:'light', goal:'accountability',
    bio:'Trying to build a consistent study routine this semester.' },
];

const PASSWORD = 'cohorta123';

async function main() {
  console.log('Seeding...');
  await prisma.roomParticipant.deleteMany();
  await prisma.studyRoom.deleteMany();
  await prisma.directMessage.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.message.deleteMany();
  await prisma.session.deleteMany();
  await prisma.groupMember.deleteMany();
  await prisma.group.deleteMany();
  await prisma.connection.deleteMany();
  await prisma.user.deleteMany();

  const hash = await bcrypt.hash(PASSWORD, 10);
  const users = [];
  for (const s of STUDENTS) {
    const u = await prisma.user.create({ data: {
      name:s.name, email:s.email, passwordHash:hash,
      major:s.major, year:s.year, avatarColor:s.avatarColor,
      courses:JSON.stringify(s.courses), availability:JSON.stringify(s.availability),
      learningStyle:s.learningStyle, intensity:s.intensity, goal:s.goal, bio:s.bio,
      onboarded:true, isPremium:s.isPremium||false, premiumPlan:s.premiumPlan||null,
      premiumSince:s.isPremium?new Date():null,
      streak: Math.floor(Math.random()*14)+1,
      totalSessions: Math.floor(Math.random()*30)+2,
    }});
    users.push(u);
  }
  const [maya,jordan,sam,priya,diego,olivia,ethan,aisha,noah] = users;
  console.log(`Created ${users.length} users (password: "${PASSWORD}")`);

  // Groups
  const algoGroup = await prisma.group.create({ data: {
    name:'Algo Study Crew', course:'CS 2110', color:'violet',
    notes:'<b>Week 9 — Heaps & Priority Queues</b><br>- Build-heap runs in O(n), not O(n log n)<br>- Review sift-down before Thursday quiz',
    members:{ create:[{userId:maya.id,role:'owner'},{userId:jordan.id,role:'member'}] },
    messages:{ create:[
      {userId:maya.id,text:'Anyone started the heap assignment yet?'},
      {userId:jordan.id,text:'Just opened it, looks rough 😅'},
      {userId:maya.id,text:'Want to do a call tonight?'},
    ]},
  }});
  const calcGroup = await prisma.group.create({ data: {
    name:'Calc III Study Pod', course:'MATH 2326', color:'pink',
    notes:"<b>Triple Integrals</b><br>- Convert to cylindrical when symmetry is circular<br>- Don't forget the extra r in dV",
    members:{ create:[{userId:sam.id,role:'owner'},{userId:priya.id,role:'member'}] },
    messages:{ create:[
      {userId:sam.id,text:'Practice exam is posted, 25 questions'},
      {userId:priya.id,text:"Let's split it three ways"},
    ]},
  }});
  const bioGroup = await prisma.group.create({ data: {
    name:'Cell Bio Reading Group', course:'BIO 2200', color:'cyan',
    notes:'<b>Signal Transduction</b><br>- Know the 3 major receptor types<br>- Practice cascade diagrams',
    members:{ create:[{userId:diego.id,role:'owner'},{userId:olivia.id,role:'member'}] },
    messages:{ create:[{userId:olivia.id,text:'Posted my summary of chapter 9 in notes!'}] },
  }});

  const inDays=(d,h=17,m=0)=>{ const dt=new Date(); dt.setDate(dt.getDate()+d); dt.setHours(h,m,0,0); return dt; };
  await prisma.session.createMany({ data:[
    {groupId:algoGroup.id, title:'Heap sort review',         date:inDays(2,19),   location:'Library Rm 204'},
    {groupId:calcGroup.id, title:'Practice exam walkthrough', date:inDays(4,16,30),location:'Math building'},
    {groupId:bioGroup.id,  title:'Chapter 9 discussion',     date:inDays(6,13),   link:'https://meet.example.com/bio'},
    {groupId:algoGroup.id, title:'Quiz prep sprint',          date:inDays(9,18),   location:'Library Rm 204'},
  ]});

  // Study Rooms (live now)
  const rooms = await Promise.all([
    prisma.studyRoom.create({ data:{
      name:'CS 2110 Live Study',  course:'CS 2110', hostId:maya.id,
      description:'Working through heap problems together. Join with questions!',
      topic:'Heap Sort & Priority Queues', isLive:true, maxCapacity:10,
      endsAt:inDays(0,22),
      participants:{ create:[{userId:maya.id,isHost:true},{userId:jordan.id}] },
    }}),
    prisma.studyRoom.create({ data:{
      name:'MATH 2326 Exam Prep', course:'MATH 2326', hostId:sam.id,
      description:'Going through all triple integral types before midterms.',
      topic:'Triple Integrals', isLive:true, maxCapacity:8, isPremium:true,
      endsAt:inDays(0,21),
      participants:{ create:[{userId:sam.id,isHost:true}] },
    }}),
    prisma.studyRoom.create({ data:{
      name:'STAT 2510 Q&A',       course:'STAT 2510', hostId:aisha.id,
      description:'Open Q&A on probability distributions.',
      topic:'Normal & Binomial Distributions', isLive:true, maxCapacity:15,
      endsAt:inDays(0,20),
      participants:{ create:[{userId:aisha.id,isHost:true},{userId:maya.id},{userId:sam.id}] },
    }}),
    prisma.studyRoom.create({ data:{
      name:'Accountability Pod',  course:'General', hostId:noah.id,
      description:'Silent co-working session. Show up, grind, stay focused.',
      topic:'Deep Work Session', isLive:true, maxCapacity:6,
      endsAt:inDays(0,23),
      participants:{ create:[{userId:noah.id,isHost:true},{userId:priya.id}] },
    }}),
  ]);

  // Direct Messages
  await prisma.directMessage.createMany({ data:[
    {senderId:jordan.id, recipientId:maya.id, text:"Hey! Great seeing you're in Algo too — want to pair on the assignment?", read:true},
    {senderId:maya.id,   recipientId:jordan.id,text:'Definitely! How about tonight at 8?', read:true},
    {senderId:jordan.id, recipientId:maya.id, text:'Perfect, Library Rm 204?', read:false},
    {senderId:sam.id,    recipientId:maya.id, text:'Saw your STAT notes, super helpful! Are you free Wednesday?', read:false},
  ]});

  // Connections
  await prisma.connection.create({data:{requesterId:sam.id,  recipientId:maya.id,  status:'pending'}});
  await prisma.connection.create({data:{requesterId:maya.id, recipientId:jordan.id,status:'accepted',respondedAt:new Date()}});
  await prisma.connection.create({data:{requesterId:aisha.id,recipientId:maya.id,  status:'accepted',respondedAt:new Date()}});

  // Notifications
  await prisma.notification.createMany({ data:[
    {userId:maya.id, type:'connection_request', text:`${sam.name} wants to connect and study together.`, link:'/requests'},
    {userId:maya.id, type:'session_reminder',   text:'Heap sort review is coming up in 2 days.',         link:`/groups/${algoGroup.id}`},
    {userId:maya.id, type:'message',            text:`${jordan.name} sent you a direct message.`,         link:`/messages/${jordan.id}`},
    {userId:maya.id, type:'room_live',          text:'STAT 2510 Q&A room is now live — join now!',        link:'/rooms'},
  ]});

  console.log('Seed complete. Login: maya@cohorta.dev / cohorta123');
}

main().catch(e=>{ console.error(e); process.exit(1); }).finally(()=>prisma.$disconnect());
