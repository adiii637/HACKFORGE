import mongoose from 'mongoose';
import Hackathon from '../src/models/Hackathon.js';
import { config } from '../src/config/env.js';

const SAMPLE_HACKATHONS = [
  {
    title: 'AI For Humanity Global Hackathon 2026',
    slug: 'ai-for-humanity-2026',
    description: 'Build production-ready AI applications solving healthcare, climate, and education challenges with cutting-edge LLMs and multimodal agents.',
    organizer: 'HackForge Foundation & Google DeepMind',
    themes: ['AI', 'HealthTech', 'Education', 'Social Good'],
    eligibility: 'Open to all developers, data scientists, and students worldwide',
    requiredSkills: ['Python', 'Node.js', 'React', 'Gemini API', 'MongoDB'],
    registrationStartDate: new Date('2026-01-01'),
    registrationDeadline: new Date('2026-12-31'),
    eventStartDate: new Date('2026-12-01'),
    eventEndDate: new Date('2026-12-15'),
    prizes: [
      { place: '1st Place', amount: '$25,000', description: 'Grand Prize + Venture Incubation' },
      { place: '2nd Place', amount: '$15,000', description: 'Runner-up award' },
      { place: 'Best Use of Gemini', amount: '$5,000', description: 'Special Category Award' },
    ],
    mode: 'ONLINE',
    location: 'Virtual',
    registrationUrl: 'https://hackforge.io/hackathons/ai-for-humanity-2026',
    bannerUrl: 'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5',
    status: 'UPCOMING',
    isFeatured: true,
    createdBy: 'admin_seed_user',
    problemStatements: [
      {
        title: 'Autonomous Medical Triage Assistant',
        description: 'Design a privacy-preserving AI agent to triage rural patient symptoms and connect them with volunteer medical professionals.',
        category: 'HealthTech',
        difficulty: 'HARD',
        resources: ['https://hl7.org/fhir/', 'https://ai.google.dev'],
      },
      {
        title: 'Personalized Adaptive Code Tutor',
        description: 'Create an interactive learning environment that generates dynamic programming roadmaps tailored to student weaknesses.',
        category: 'Education',
        difficulty: 'MEDIUM',
        resources: ['https://developer.mozilla.org'],
      },
    ],
  },
  {
    title: 'Web3 & Decentralized Collaboration Hackathon',
    slug: 'web3-collab-hack-2026',
    description: 'Create decentralized team workspaces, governance modules, and trustless hackathon bounty distribution smart contracts.',
    organizer: 'OpenWeb Collective',
    themes: ['Web3', 'Blockchain', 'DAO', 'FinTech'],
    eligibility: 'Developers familiar with smart contracts, Solidity, or distributed backend systems',
    requiredSkills: ['Solidity', 'JavaScript', 'Node.js', 'Ethers.js'],
    registrationStartDate: new Date('2026-02-01'),
    registrationDeadline: new Date('2026-11-30'),
    eventStartDate: new Date('2026-12-05'),
    eventEndDate: new Date('2026-12-08'),
    prizes: [
      { place: '1st Place', amount: '$20,000', description: 'Main Pool Prize' },
      { place: 'Best Smart Contract Security', amount: '$5,000', description: 'Audited Track' },
    ],
    mode: 'HYBRID',
    location: 'Bangalore, India & Virtual',
    registrationUrl: 'https://hackforge.io/hackathons/web3-collab-hack-2026',
    bannerUrl: 'https://images.unsplash.com/photo-1639762681485-074b7f938ba0',
    status: 'UPCOMING',
    isFeatured: true,
    createdBy: 'admin_seed_user',
    problemStatements: [
      {
        title: 'Decentralized Hackathon Escrow & Voting',
        description: 'Build a multi-sig smart contract system that holds hackathon sponsor prize pools and disperses rewards upon community jury votes.',
        category: 'FinTech',
        difficulty: 'HARD',
        resources: ['https://ethereum.org/developers'],
      },
    ],
  },
  {
    title: 'Cloud Native Microservices Hackathon',
    slug: 'cloud-native-sprint-2026',
    description: 'Demonstrate resilient, distributed microservices architectures with event-driven streaming, observability, and containerization.',
    organizer: 'CloudNative Guild',
    themes: ['Cloud', 'DevOps', 'Microservices', 'Kafka'],
    eligibility: 'Backend and platform engineers',
    requiredSkills: ['Node.js', 'Docker', 'Kafka', 'Redis', 'Kubernetes'],
    registrationStartDate: new Date('2026-03-01'),
    registrationDeadline: new Date('2026-12-20'),
    eventStartDate: new Date('2026-12-22'),
    eventEndDate: new Date('2026-12-25'),
    prizes: [
      { place: '1st Place', amount: '$10,000', description: 'Production Architecture Champion' },
    ],
    mode: 'ONLINE',
    location: 'Virtual',
    registrationUrl: 'https://hackforge.io/hackathons/cloud-native-sprint-2026',
    bannerUrl: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa',
    status: 'UPCOMING',
    isFeatured: false,
    createdBy: 'admin_seed_user',
    problemStatements: [
      {
        title: 'Real-time Distributed Event Mesh',
        description: 'Construct a multi-region Kafka-backed pub-sub pipeline handling 100k requests/second with zero message loss.',
        category: 'DevOps',
        difficulty: 'EXPERT',
        resources: ['https://kafka.apache.org'],
      },
    ],
  },
];

async function seed() {
  console.log(`Connecting to MongoDB at: ${config.mongoUri}...`);
  await mongoose.connect(config.mongoUri);
  console.log('Connected to MongoDB.');

  for (const item of SAMPLE_HACKATHONS) {
    const existing = await Hackathon.findOne({ slug: item.slug });
    if (!existing) {
      await Hackathon.create(item);
      console.log(`✅ Seeded hackathon: "${item.title}"`);
    } else {
      console.log(`ℹ️ Hackathon "${item.slug}" already exists. Skipping.`);
    }
  }

  const count = await Hackathon.countDocuments();
  console.log(`\n🎉 Seeding complete. Total hackathons in database: ${count}`);
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error('Seeding failed:', err);
  process.exit(1);
});
