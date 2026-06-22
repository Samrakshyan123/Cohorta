// Run with: node prisma/seed.js  (or `npm run db:seed`)
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

const STUDENTS = [
  { name: 'Maya Chen', email: 'maya@cohorta.dev', major: 'Computer Science', year: 'Junior', avatarColor: 'violet',
    courses: ['CS 2110', 'CS 3300', 'STAT 2510'],
    availability: { Mon: ['evening'], Tue: ['afternoon', 'evening'], Wed: ['evening'], Thu: ['afternoon'], Sun: ['afternoon', 'evening'] },
    learningStyle: 'visual', intensity: 'balanced', goal: 'examPrep',
    bio: 'CS junior who turns algorithms into whiteboard doodles.' },
  { name: 'Jordan Patel', email: 'jordan@cohorta.dev', major: 'Computer Science', year: 'Senior', avatarColor: 'cyan',
    courses: ['CS 2110', 'CS 4780'],
    availability: { Mon: ['evening'], Wed: ['evening'], Thu: ['evening'], Sat: ['morning', 'afternoon'] },
    learningStyle: 'handsOn', intensity: 'intense', goal: 'deepUnderstanding',
    bio: 'ML enthusiast, always down for a late-night debugging session.' },
  { name: 'Sam Rivera', email: 'sam@cohorta.dev', major: 'Mathematics', year: 'Sophomore', avatarColor: 'pink',
    courses: ['MATH 2326', 'MATH 3100', 'STAT 2510'],
    availability: { Tue: ['morning'], Wed: ['morning', 'afternoon'], Fri: ['afternoon'], Sun: ['afternoon'] },
    learningStyle: 'verbal', intensity: 'balanced', goal: 'homework',
    bio: 'Math sophomore — happiest mid-proof with a whiteboard marker.' },
  { name: 'Priya Nair', email: 'priya@cohorta.dev', major: 'Mathematics', year: 'Junior', avatarColor: 'amber',
    courses: ['MATH 2326', 'PHYS 2010'],
    availability: { Mon: ['afternoon'], Thu: ['afternoon', 'evening'], Sat: ['morning'] },
    learningStyle: 'visual', intensity: 'light', goal: 'accountability',
    bio: 'Looking for a steady study buddy to keep both of us on track.' },
  { name: 'Diego Alvarez', email: 'diego@cohorta.dev', major: 'Biology', year: 'Sophomore', avatarColor: 'cyan',
    courses: ['BIO 2200', 'CHEM 1100'],
    availability: { Mon: ['morning'], Tue: ['morning', 'afternoon'], Thu: ['morning'], Sun: ['evening'] },
    learningStyle: 'handsOn', intensity: 'balanced', goal: 'examPrep',
    bio: 'Pre-med, lives in the library during exam season.' },
  { name: 'Olivia Kim', email: 'olivia@cohorta.dev', major: 'Biology', year: 'Senior', avatarColor: 'violet',
    courses: ['BIO 2200', 'CHEM 1100', 'STAT 2510'],
    availability: { Wed: ['morning'], Thu: ['morning'], Fri: ['morning', 'afternoon'] },
    learningStyle: 'group', intensity: 'intense', goal: 'deepUnderstanding',
    bio: 'Senior thesis on cell signaling. Loves teaching what she just learned.' },
  { name: 'Ethan Brooks', email: 'ethan@cohorta.dev', major: 'History', year: 'Freshman', avatarColor: 'amber',
    courses: ['HIST 1332', 'ENG 2100'],
    availability: { Mon: ['evening'], Tue: ['evening'], Sat: ['afternoon', 'evening'] },
    learningStyle: 'verbal', intensity: 'light', goal: 'homework',
    bio: 'First-year, still figuring out how college studying works.' },
  { name: 'Aisha Bello', email: 'aisha@cohorta.dev', major: 'Economics', year: 'Junior', avatarColor: 'pink',
    courses: ['ECON 2010', 'ACCT 2301', 'STAT 2510'],
    availability: { Tue: ['evening'], Wed: ['evening'], Fri: ['evening'], Sun: ['morning'] },
    learningStyle: 'group', intensity: 'balanced', goal: 'examPrep',
    bio: 'Econ junior building a study group that actually meets every week.' },
  { name: 'Noah Williams', email: 'noah@cohorta.dev', major: 'Psychology', year: 'Sophomore', avatarColor: 'cyan',
    courses: ['PSYC 1010', 'ENG 2100'],
    availability: { Mon: ['afternoon'], Wed: ['afternoon'], Fri: ['afternoon'] },
    learningStyle: 'visual', intensity: 'light', goal: 'accountability',
    bio: 'Trying to build a consistent study routine this semester.' },
];

const DEMO_PASSWORD = 'cohorta123';

async function main() {
  console.log('Seeding database...');
  await prisma.notification.deleteMany();
  await prisma.message.deleteMany();
  await prisma.session.deleteMany();
  await prisma.groupMember.deleteMany();
  await prisma.group.deleteMany();
  await prisma.connection.deleteMany();
  await prisma.user.deleteMany();

  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);

  const users = [];
  for (const s of STUDENTS) {
    const user = await prisma.user.create({
      data: {
        name: s.name,
        email: s.email,
        passwordHash,
        major: s.major,
        year: s.year,
        avatarColor: s.avatarColor,
        courses: JSON.stringify(s.courses),
        availability: JSON.stringify(s.availability),
        learningStyle: s.learningStyle,
        intensity: s.intensity,
        goal: s.goal,
        bio: s.bio,
        onboarded: true,
      },
    });
    users.push(user);
  }
  const [maya, jordan, sam, priya, diego, olivia, ethan, aisha, noah] = users;
  console.log(`Created ${users.length} demo users (password for all: "${DEMO_PASSWORD}")`);

  // Groups
  const algoGroup = await prisma.group.create({
    data: {
      name: 'Algo Study Crew',
      course: 'CS 2110',
      color: 'violet',
      notes: '<b>Week 9 — Heaps &amp; Priority Queues</b><br>- Build-heap runs in O(n), not O(n log n)<br>- Review sift-down vs sift-up before Thursday quiz',
      members: {
        create: [
          { userId: maya.id, role: 'owner' },
          { userId: jordan.id, role: 'member' },
        ],
      },
      messages: {
        create: [
          { userId: maya.id, text: 'Anyone started the heap assignment yet?' },
          { userId: jordan.id, text: 'Just opened it, looks rough 😅' },
          { userId: maya.id, text: 'Want to do a call tonight?' },
        ],
      },
    },
  });

  const calcGroup = await prisma.group.create({
    data: {
      name: 'Calc III Study Pod',
      course: 'MATH 2326',
      color: 'pink',
      notes: '<b>Triple Integrals</b><br>- Convert to cylindrical when symmetry is circular<br>- Don\'t forget the extra r in dV',
      members: {
        create: [
          { userId: sam.id, role: 'owner' },
          { userId: priya.id, role: 'member' },
        ],
      },
      messages: {
        create: [
          { userId: sam.id, text: 'Practice exam is posted, 25 questions' },
          { userId: priya.id, text: "Perfect, let's split it three ways" },
        ],
      },
    },
  });

  const bioGroup = await prisma.group.create({
    data: {
      name: 'Cell Bio Reading Group',
      course: 'BIO 2200',
      color: 'cyan',
      notes: '<b>Signal Transduction</b><br>- Know the 3 major receptor types<br>- Practice the cascade diagrams',
      members: {
        create: [
          { userId: diego.id, role: 'owner' },
          { userId: olivia.id, role: 'member' },
        ],
      },
      messages: {
        create: [{ userId: olivia.id, text: 'Posted my summary of chapter 9 in notes!' }],
      },
    },
  });

  // Sessions
  const inDays = (d, h = 17, m = 0) => {
    const dt = new Date();
    dt.setDate(dt.getDate() + d);
    dt.setHours(h, m, 0, 0);
    return dt;
  };
  await prisma.session.createMany({
    data: [
      { groupId: algoGroup.id, title: 'Heap sort review', date: inDays(2, 19), location: 'Library Rm 204', link: 'https://meet.example.com/algo' },
      { groupId: calcGroup.id, title: 'Practice exam walkthrough', date: inDays(4, 16, 30), location: 'Math building 2nd floor', link: null },
      { groupId: bioGroup.id, title: 'Chapter 9 discussion', date: inDays(6, 13), location: null, link: 'https://meet.example.com/bio' },
      { groupId: algoGroup.id, title: 'Quiz prep sprint', date: inDays(9, 18), location: 'Library Rm 204', link: null },
    ],
  });

  // Notifications for Maya (the user most likely to be logged in first during a demo)
  await prisma.notification.createMany({
    data: [
      { userId: maya.id, type: 'group_invite', text: 'You were added to "Algo Study Crew".', link: `/groups/${algoGroup.id}`, read: true },
      { userId: maya.id, type: 'session_reminder', text: 'Heap sort review is coming up in 2 days.', link: `/groups/${algoGroup.id}` },
    ],
  });

  // A pending + an accepted connection so the Requests inbox has real data on first load
  await prisma.connection.create({
    data: { requesterId: sam.id, recipientId: maya.id, status: 'pending' },
  });
  await prisma.notification.create({
    data: { userId: maya.id, type: 'connection_request', text: `${sam.name} wants to connect and study together.`, link: '/requests' },
  });
  await prisma.connection.create({
    data: { requesterId: maya.id, recipientId: jordan.id, status: 'accepted', respondedAt: new Date() },
  });

  console.log('Seed complete.');
  console.log('Demo login: maya@cohorta.dev / cohorta123 (any seeded student email works, same password)');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
