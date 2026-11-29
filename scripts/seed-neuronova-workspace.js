import mongoose from 'mongoose';

const TEAM_ID = '6b0bb2c210d22c9436b9d165';
const ADITYA_ID = '6b0b2252043faec088f92e49'; // Team Lead
const MAYANK_ID = '6b0b2253043faec088f92e4d'; // Developer

async function seed() {
  const uri = 'mongodb://hackforge_admin:hackforge_secret_pass@127.0.0.1:27017/hackforge_team_workspace?authSource=admin';
  const conn = await mongoose.createConnection(uri).asPromise();
  console.log('Connected to MongoDB hackforge_team_workspace');

  // 1. Seed Workspace (Blueprint & Resources)
  const resources = [
    {
      name: 'National Tele-MANAS 24/7 Mental Health Helpline',
      title: 'National Tele-MANAS 24/7 Mental Health Helpline',
      url: 'https://telemanas.mohfw.gov.in',
      type: 'DOCUMENTATION',
      addedBy: ADITYA_ID,
      addedAt: new Date(Date.now() - 86400000 * 3),
    },
    {
      name: 'WHO Guidelines on Mental Health & Academic Stress',
      title: 'WHO Guidelines on Mental Health & Academic Stress',
      url: 'https://www.who.int/publications/i/item/9789240053052',
      type: 'DOCUMENTATION',
      addedBy: ADITYA_ID,
      addedAt: new Date(Date.now() - 86400000 * 2.5),
    },
    {
      name: 'NeuroNova Figma UI Design System & Calming Palette',
      title: 'NeuroNova Figma UI Design System & Calming Palette',
      url: 'https://figma.com/@hackforge/neuron-nova-wellness-kit',
      type: 'DESIGN',
      addedBy: MAYANK_ID,
      addedAt: new Date(Date.now() - 86400000 * 2),
    },
    {
      name: 'KIRAN National 24/7 Mental Health Rehabilitation Line',
      title: 'KIRAN National 24/7 Mental Health Rehabilitation Line',
      url: 'https://pib.gov.in/PressReleasePage.aspx?PRID=1652079',
      type: 'LINK',
      addedBy: ADITYA_ID,
      addedAt: new Date(Date.now() - 86400000 * 1.8),
    },
    {
      name: 'Guided Audio Meditation & Mindfulness Audio Assets',
      title: 'Guided Audio Meditation & Mindfulness Audio Assets',
      url: 'https://freemindfulness.org/download',
      type: 'DATASET',
      addedBy: MAYANK_ID,
      addedAt: new Date(Date.now() - 86400000 * 1.5),
    },
    {
      name: 'PHQ-9 & GAD-7 Validated Clinical Screener Standards',
      title: 'PHQ-9 & GAD-7 Validated Clinical Screener Standards',
      url: 'https://www.apa.org/depression-guideline/patient-health-questionnaire.pdf',
      type: 'DOCUMENTATION',
      addedBy: ADITYA_ID,
      addedAt: new Date(Date.now() - 86400000 * 1.2),
    },
    {
      name: 'NeuroNova HackForge Backend Microservices Repo',
      title: 'NeuroNova HackForge Backend Microservices Repo',
      url: 'https://github.com/adiii637/HACKFORGE',
      type: 'REPOSITORY',
      addedBy: MAYANK_ID,
      addedAt: new Date(Date.now() - 86400000 * 0.8),
    },
    {
      name: 'Student Mental Wellbeing OpenAPI 3.0 Specification',
      title: 'Student Mental Wellbeing OpenAPI 3.0 Specification',
      url: 'http://localhost:5000/docs/mental-health-api.json',
      type: 'API_SPEC',
      addedBy: MAYANK_ID,
      addedAt: new Date(Date.now() - 86400000 * 0.4),
    },
  ];

  const workspaceData = {
    teamId: TEAM_ID,
    projectName: 'NeuroNova – Student Mental Wellness Platform',
    projectDescription:
      'NeuroNova is an AI-powered, empathetic student mental health platform designed to combat university burnout, academic anxiety, and depression. Built for HackForge, it combines daily mood self-assessments, anonymous peer support circles, crisis escalation hotlines, and certified mentor guidance to provide students with 24/7 accessible, stigma-free mental health support.',
    problemStatement:
      'Over 60% of university students report severe stress, academic burnout, and loneliness, but campus counseling resources face weeks-long waitlists. Students need proactive, private, real-time wellness intervention and peer-mentor networks before distress turns into crisis.',
    techStack: [
      'React 18',
      'Node.js',
      'Express',
      'MongoDB',
      'Socket.io',
      'Apache Kafka',
      'Tailwind CSS',
      'Chart.js',
      'Gemini AI',
    ],
    githubRepositoryUrl: 'https://github.com/adiii637/HACKFORGE',
    projectStatus: 'IN_PROGRESS',
    resources,
  };

  await conn.collection('workspaces').updateOne(
    { teamId: TEAM_ID },
    { $set: workspaceData },
    { upsert: true }
  );
  console.log('✅ Workspace blueprint and resources updated for NeuroNova');

  // 2. Seed Tasks (Kanban)
  await conn.collection('tasks').deleteMany({ teamId: TEAM_ID });

  const tasks = [
    {
      teamId: TEAM_ID,
      title: 'Design Student Mental Health UI Mockups & Calming Theme',
      description:
        'Create accessible, soothing dark/light theme UI components in Figma with WCAG AAA contrast for anxiety-reducing visual experience.',
      status: 'DONE',
      priority: 'HIGH',
      createdBy: ADITYA_ID,
      assignedTo: ADITYA_ID,
      dueDate: new Date('2026-12-02'),
      tags: ['Design', 'UI/UX', 'Accessibility'],
      position: 0,
      createdAt: new Date(Date.now() - 86400000 * 3),
      updatedAt: new Date(Date.now() - 86400000 * 2),
    },
    {
      teamId: TEAM_ID,
      title: 'Set up Student Mood Tracker & Daily Check-in Schema',
      description:
        'Implement MongoDB models to capture 5-point emotional scores, stress triggers, sleep hours, and journal notes.',
      status: 'DONE',
      priority: 'HIGH',
      createdBy: MAYANK_ID,
      assignedTo: MAYANK_ID,
      dueDate: new Date('2026-12-03'),
      tags: ['Backend', 'Database', 'Mental Health'],
      position: 1,
      createdAt: new Date(Date.now() - 86400000 * 3),
      updatedAt: new Date(Date.now() - 86400000 * 1.5),
    },
    {
      teamId: TEAM_ID,
      title: 'Build Real-time Anonymous Peer Support Circles with WebSockets',
      description:
        'Enable students experiencing exam stress to connect anonymously in moderated, ephemeral group chats.',
      status: 'IN_PROGRESS',
      priority: 'URGENT',
      createdBy: MAYANK_ID,
      assignedTo: MAYANK_ID,
      dueDate: new Date('2026-12-05'),
      tags: ['WebSockets', 'Chat', 'Peer Support'],
      position: 0,
      createdAt: new Date(Date.now() - 86400000 * 2),
      updatedAt: new Date(Date.now() - 86400000 * 0.5),
    },
    {
      teamId: TEAM_ID,
      title: 'Integrate Crisis Hotlines & 24/7 Emergency Escalation API',
      description:
        'Hook into Tele-MANAS, KIRAN (1800-599-0019) and Vandrevala Foundation APIs for instant emergency assistance modal.',
      status: 'IN_PROGRESS',
      priority: 'URGENT',
      createdBy: ADITYA_ID,
      assignedTo: ADITYA_ID,
      dueDate: new Date('2026-12-06'),
      tags: ['Crisis Support', 'Emergency', 'Integration'],
      position: 1,
      createdAt: new Date(Date.now() - 86400000 * 2),
      updatedAt: new Date(Date.now() - 86400000 * 0.5),
    },
    {
      teamId: TEAM_ID,
      title: 'Implement AI Guided Meditation & Breathing Assistant',
      description:
        'Interactive audio-visual 4-7-8 breathing exercise widget and AI-driven personalized cognitive reframing suggestions.',
      status: 'IN_REVIEW',
      priority: 'MEDIUM',
      createdBy: ADITYA_ID,
      assignedTo: MAYANK_ID,
      dueDate: new Date('2026-12-07'),
      tags: ['AI', 'Wellness', 'Frontend'],
      position: 0,
      createdAt: new Date(Date.now() - 86400000 * 1.5),
      updatedAt: new Date(),
    },
    {
      teamId: TEAM_ID,
      title: 'Develop Campus Mentor & Counselor Booking System',
      description:
        'Direct 1-on-1 scheduling integration allowing verified mentors like Ghanshyam Sir to review student distress requests.',
      status: 'IN_REVIEW',
      priority: 'HIGH',
      createdBy: ADITYA_ID,
      assignedTo: ADITYA_ID,
      dueDate: new Date('2026-12-08'),
      tags: ['Mentorship', 'Scheduling'],
      position: 1,
      createdAt: new Date(Date.now() - 86400000 * 1),
      updatedAt: new Date(),
    },
    {
      teamId: TEAM_ID,
      title: 'Create End-to-End Encryption for Student Wellness Journals',
      description:
        'Implement client-side AES-256-GCM encryption so private reflection logs remain strictly confidential.',
      status: 'TODO',
      priority: 'HIGH',
      createdBy: MAYANK_ID,
      assignedTo: MAYANK_ID,
      dueDate: new Date('2026-12-10'),
      tags: ['Security', 'Privacy', 'Encryption'],
      position: 0,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
    {
      teamId: TEAM_ID,
      title: 'Build Weekly Mental Health Analytics & Burnout Predictor',
      description:
        'Visualize stress vs sleep correlations and flag early burnout warning signs before midterms and finals.',
      status: 'TODO',
      priority: 'MEDIUM',
      createdBy: ADITYA_ID,
      assignedTo: ADITYA_ID,
      dueDate: new Date('2026-12-12'),
      tags: ['Analytics', 'Data Viz', 'Prevention'],
      position: 1,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
    {
      teamId: TEAM_ID,
      title: 'Publish Kafka Event Stream for Student Wellbeing Alerts',
      description:
        'Publish anonymous sentiment telemetry to student-wellbeing-alerts Kafka topic for trigger threshold detection.',
      status: 'TODO',
      priority: 'LOW',
      createdBy: MAYANK_ID,
      assignedTo: MAYANK_ID,
      dueDate: new Date('2026-12-14'),
      tags: ['Kafka', 'Microservices', 'Telemetry'],
      position: 2,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
  ];

  await conn.collection('tasks').insertMany(tasks);
  console.log(`✅ Seeded ${tasks.length} tasks for NeuroNova Kanban`);

  // 3. Seed Milestones
  await conn.collection('milestones').deleteMany({ teamId: TEAM_ID });

  const milestones = [
    {
      teamId: TEAM_ID,
      title: 'M1: Problem Discovery & Mental Health Expert Alignment',
      description:
        'Interviewed university students on academic stress and consulted with Prof. Ghanshyam Sir on high-pressure triggers.',
      dueDate: new Date('2026-12-01'),
      status: 'COMPLETED',
      createdAt: new Date(Date.now() - 86400000 * 3),
      updatedAt: new Date(Date.now() - 86400000 * 2),
    },
    {
      teamId: TEAM_ID,
      title: 'M2: Core UI System & Soothing Accessibility Design',
      description:
        'Designed calm, high-contrast, low-cognitive-load Figma UI kit for students undergoing acute anxiety.',
      dueDate: new Date('2026-12-03'),
      status: 'COMPLETED',
      createdAt: new Date(Date.now() - 86400000 * 3),
      updatedAt: new Date(Date.now() - 86400000 * 1.5),
    },
    {
      teamId: TEAM_ID,
      title: 'M3: Mood Logging Engine & Microservices Foundation',
      description:
        'Implemented daily emotional self-check-ins, stress factor logs, and secure user data isolation.',
      dueDate: new Date('2026-12-06'),
      status: 'IN_PROGRESS',
      createdAt: new Date(Date.now() - 86400000 * 2),
      updatedAt: new Date(),
    },
    {
      teamId: TEAM_ID,
      title: 'M4: Emergency Crisis Response & Hotline Integration',
      description:
        'Integrated 24/7 Tele-MANAS and national mental health helplines for one-touch emergency escalation.',
      dueDate: new Date('2026-12-08'),
      status: 'IN_PROGRESS',
      createdAt: new Date(Date.now() - 86400000 * 2),
      updatedAt: new Date(),
    },
    {
      teamId: TEAM_ID,
      title: 'M5: Anonymous Peer Support & Live Chat Rooms',
      description:
        'Deployed WebSockets-based ephemeral peer circles for exam anxiety and shared campus struggles.',
      dueDate: new Date('2026-12-10'),
      status: 'PENDING',
      createdAt: new Date(),
      updatedAt: new Date(),
    },
    {
      teamId: TEAM_ID,
      title: 'M6: Campus Counselor & Mentor Network Integration',
      description:
        'Enabled direct confidential scheduling and messaging channels between students and mentors like Ghanshyam Sir.',
      dueDate: new Date('2026-12-12'),
      status: 'PENDING',
      createdAt: new Date(),
      updatedAt: new Date(),
    },
    {
      teamId: TEAM_ID,
      title: 'M7: Confidential Journaling with E2E Encryption',
      description:
        'Client-side AES-256 encryption for personal wellness logs, self-care checklists, and gratitude journaling.',
      dueDate: new Date('2026-12-14'),
      status: 'PENDING',
      createdAt: new Date(),
      updatedAt: new Date(),
    },
    {
      teamId: TEAM_ID,
      title: 'M8: Pilot Campus Deployment & Hackathon Presentation',
      description:
        '50-student campus beta testing, outcome validation, and final pitch deck presentation to judging panel.',
      dueDate: new Date('2026-12-16'),
      status: 'PENDING',
      createdAt: new Date(),
      updatedAt: new Date(),
    },
  ];

  await conn.collection('milestones').insertMany(milestones);
  console.log(`✅ Seeded ${milestones.length} milestones for NeuroNova`);

  await conn.close();
  console.log('Seeding completed successfully!');
  process.exit(0);
}

seed().catch((err) => {
  console.error('Seeding error:', err);
  process.exit(1);
});
