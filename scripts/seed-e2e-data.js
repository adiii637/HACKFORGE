import http from 'http';

const GATEWAY_URL = 'http://127.0.0.1:5000';

async function api(path, method = 'GET', body = null, token = null) {
  const url = new URL(path, GATEWAY_URL);
  const options = {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  };

  return new Promise((resolve, reject) => {
    const req = http.request(url, options, (res) => {
      let data = '';
      res.on('data', (chunk) => (data += chunk));
      res.on('end', () => {
        let json = null;
        try {
          json = JSON.parse(data);
        } catch {
          json = { raw: data };
        }
        resolve({ status: res.statusCode, data: json });
      });
    });

    req.on('error', reject);
    if (body) {
      req.write(JSON.stringify(body));
    }
    req.end();
  });
}

async function loginUser(email, password) {
  const res = await api('/api/auth/login', 'POST', { email, password });
  const token = res.data.accessToken || res.data.token;
  if (res.status === 200 && token) {
    return { token, user: res.data.user };
  }
  return null;
}

async function registerOrLogin(name, email, password, role = null) {
  const body = { name, email, password };
  if (role) body.role = role;
  const regRes = await api('/api/auth/register', 'POST', body);
  const regToken = regRes.data.accessToken || regRes.data.token;
  if (regRes.status === 201 && regToken) {
    return { token: regToken, user: regRes.data.user };
  }
  // If already registered, login
  const loginRes = await loginUser(email, password);
  if (loginRes) return loginRes;
  throw new Error(`Failed to register or login ${email}: ${JSON.stringify(regRes.data)}`);
}

async function main() {
  console.log('========================================================================');
  console.log('🌱 HACKFORGE TEST DATA SEEDING (E2E ACCOUNTS & HACKATHONS)');
  console.log('========================================================================\n');

  // 1. Authenticate Admin
  console.log('▶ [1/4] Authenticating Admin user (admin@hackforge.dev)...');
  const adminAuth = await loginUser('admin@hackforge.dev', 'AdminPass123!');
  if (!adminAuth) {
    throw new Error('Admin login failed. Please ensure seed-admin.js has been run.');
  }
  console.log('  ✅ Admin authenticated successfully.');

  // 2. Register/Login 6 Test Users with Distinct Profiles
  console.log('\n▶ [2/4] Provisioning 6 Test User Accounts...');
  const testUsersData = [
    {
      name: 'Alice Leader',
      email: 'leader.alice@hackforge.test',
      password: 'TestLeader123!',
      roleDescription: 'Team Leader',
      profile: {
        bio: 'Senior full-stack team leader passionate about building real-world AI applications.',
        experience: '5+ years full-stack lead',
        availability: 'AVAILABLE',
        preferredDomains: ['AI & Machine Learning', 'Cloud Architecture'],
        interests: ['GenAI', 'Microservices', 'Hackathons'],
      },
      skills: [
        { name: 'JavaScript', proficiency: 'EXPERT', yearsExperience: 5 },
        { name: 'React', proficiency: 'ADVANCED', yearsExperience: 4 },
        { name: 'Node.js', proficiency: 'EXPERT', yearsExperience: 5 },
        { name: 'Docker', proficiency: 'ADVANCED', yearsExperience: 3 },
      ],
    },
    {
      name: 'Bob Frontend',
      email: 'dev.bob@hackforge.test',
      password: 'TestDev123!',
      roleDescription: 'Frontend Developer',
      profile: {
        bio: 'UI/UX engineer focused on responsive, accessible and animated web applications.',
        experience: '3 years frontend engineer',
        availability: 'AVAILABLE',
        preferredDomains: ['Frontend & Design', 'EdTech'],
        interests: ['TailwindCSS', 'Framer Motion', 'React'],
      },
      skills: [
        { name: 'React', proficiency: 'EXPERT', yearsExperience: 4 },
        { name: 'Tailwind CSS', proficiency: 'EXPERT', yearsExperience: 3 },
        { name: 'TypeScript', proficiency: 'ADVANCED', yearsExperience: 3 },
        { name: 'UI/UX', proficiency: 'ADVANCED', yearsExperience: 2 },
      ],
    },
    {
      name: 'Charlie Backend',
      email: 'dev.charlie@hackforge.test',
      password: 'TestDev123!',
      roleDescription: 'Backend Developer',
      profile: {
        bio: 'Distributed systems backend developer with Kafka and microservices background.',
        experience: '4 years backend systems',
        availability: 'AVAILABLE',
        preferredDomains: ['FinTech & Blockchain', 'Cloud Architecture'],
        interests: ['Kafka', 'MongoDB', 'Redis', 'Node.js'],
      },
      skills: [
        { name: 'Node.js', proficiency: 'EXPERT', yearsExperience: 4 },
        { name: 'MongoDB', proficiency: 'EXPERT', yearsExperience: 4 },
        { name: 'Kafka', proficiency: 'ADVANCED', yearsExperience: 2 },
        { name: 'Redis', proficiency: 'ADVANCED', yearsExperience: 3 },
      ],
    },
    {
      name: 'Dana AI Engineer',
      email: 'dev.dana@hackforge.test',
      password: 'TestDev123!',
      roleDescription: 'AI / ML Engineer',
      profile: {
        bio: 'AI researcher specializing in LLM prompt orchestration, fine-tuning and PyTorch models.',
        experience: '3 years AI engineer',
        availability: 'AVAILABLE',
        preferredDomains: ['AI & Machine Learning', 'HealthTech'],
        interests: ['LLMs', 'Gemini API', 'PyTorch', 'Vector DBs'],
      },
      skills: [
        { name: 'Python', proficiency: 'EXPERT', yearsExperience: 4 },
        { name: 'Machine Learning', proficiency: 'ADVANCED', yearsExperience: 3 },
        { name: 'Gemini API', proficiency: 'ADVANCED', yearsExperience: 2 },
        { name: 'PyTorch', proficiency: 'INTERMEDIATE', yearsExperience: 2 },
      ],
    },
    {
      name: 'Elena DevOps',
      email: 'dev.elena@hackforge.test',
      password: 'TestDev123!',
      roleDescription: 'DevOps & Cloud Engineer',
      profile: {
        bio: 'Cloud infra engineer who loves containerization, CI/CD automation and zero-downtime deploys.',
        experience: '4 years DevOps',
        availability: 'AVAILABLE',
        preferredDomains: ['Cybersecurity', 'Cloud Architecture'],
        interests: ['Docker', 'Kubernetes', 'CI/CD', 'Security'],
      },
      skills: [
        { name: 'Docker', proficiency: 'EXPERT', yearsExperience: 4 },
        { name: 'Kubernetes', proficiency: 'ADVANCED', yearsExperience: 3 },
        { name: 'AWS', proficiency: 'ADVANCED', yearsExperience: 3 },
        { name: 'CI/CD', proficiency: 'EXPERT', yearsExperience: 4 },
      ],
    },
    {
      name: 'Marcus Mentor',
      email: 'mentor.marcus@hackforge.test',
      password: 'TestMentor123!',
      role: 'MENTOR',
      roleDescription: 'Senior Technical Mentor',
      profile: {
        bio: 'Principal Architect with 10+ years mentoring student hackathons in distributed AI architectures.',
        experience: '10+ years Principal Architect',
        availability: 'AVAILABLE',
        preferredDomains: ['AI & Machine Learning', 'FinTech & Blockchain', 'Cloud Architecture'],
        interests: ['System Architecture', 'Mentorship', 'Scalability'],
      },
      skills: [
        { name: 'System Design', proficiency: 'EXPERT', yearsExperience: 10 },
        { name: 'Microservices', proficiency: 'EXPERT', yearsExperience: 8 },
        { name: 'Cloud Architecture', proficiency: 'EXPERT', yearsExperience: 7 },
        { name: 'AI Architecture', proficiency: 'EXPERT', yearsExperience: 5 },
      ],
    },
  ];

  const provisionedUsers = [];

  for (const u of testUsersData) {
    const auth = await registerOrLogin(u.name, u.email, u.password, u.role || null);
    // Update profile
    await api('/api/users/profile', 'PATCH', u.profile, auth.token);
    // Update skills
    await api('/api/users/skills', 'PUT', { skills: u.skills }, auth.token);

    provisionedUsers.push({
      id: auth.user.id || auth.user._id,
      name: u.name,
      email: u.email,
      password: u.password,
      roleDescription: u.roleDescription,
      token: auth.token,
    });
    console.log(`  ✅ [${u.roleDescription}] ${u.name} (${u.email}) ready.`);
  }

  // 3. Create 10 Realistic Hackathons via Admin API
  console.log('\n▶ [3/4] Creating 10 Realistic Hackathons via Admin Dashboard API...');
  const hackathonsData = [
    {
      title: 'Global AI HackFest 2026',
      description: 'Build cutting-edge multi-modal AI agents and generative solutions that solve critical global challenges in climate, accessibility, and education.',
      organizer: 'OpenAI & Google Cloud Community',
      themes: ['AI & Machine Learning', 'Generative AI', 'Accessibility'],
      problemStatements: [
        {
          title: 'Automated Emergency Response Agent',
          description: 'Build an autonomous multi-modal AI agent that ingests emergency calls and sensor telemetry to prioritize dispatches.',
          category: 'AI & Machine Learning',
          difficulty: 'HARD',
        },
        {
          title: 'Adaptive Voice-First Developer Workspace',
          description: 'Adaptive voice-first user interface enabling visually impaired developers to navigate code and execute builds.',
          category: 'Accessibility',
          difficulty: 'MEDIUM',
        },
      ],
      eligibility: 'Open to all developers, students and researchers worldwide.',
      requiredSkills: ['Python', 'React', 'Gemini API', 'Machine Learning'],
      registrationDeadline: new Date(Date.now() + 15 * 86400000).toISOString(),
      eventStartDate: new Date(Date.now() + 16 * 86400000).toISOString(),
      eventEndDate: new Date(Date.now() + 18 * 86400000).toISOString(),
      prizes: [
        { place: '1st Place', amount: '$15,000 + Cloud Credits', description: 'Grand Champion Prize' },
        { place: 'Runner Up', amount: '$7,500', description: 'Second place prize' },
      ],
      isPublished: true,
      isFeatured: true,
    },
    {
      title: 'Fintech Horizon 2026',
      description: 'Reimagine digital finance, cross-border payments, micro-lending, and automated algorithmic fraud prevention.',
      organizer: 'Stripe & Visa Developer Network',
      themes: ['FinTech & Blockchain', 'Security', 'Banking'],
      problemStatements: [
        {
          title: 'Sub-second Algorithmic Fraud Detection',
          description: 'Real-time anomaly scoring for ultra-high-frequency transaction streams under 50ms latency.',
          category: 'Security',
          difficulty: 'HARD',
        },
      ],
      eligibility: 'University students and early-career software engineers.',
      requiredSkills: ['Node.js', 'Kafka', 'Redis', 'MongoDB'],
      registrationDeadline: new Date(Date.now() + 20 * 86400000).toISOString(),
      eventStartDate: new Date(Date.now() + 21 * 86400000).toISOString(),
      eventEndDate: new Date(Date.now() + 23 * 86400000).toISOString(),
      prizes: [{ place: '1st Place', amount: '$12,000', description: 'Fintech Winner' }],
      isPublished: true,
      isFeatured: true,
    },
    {
      title: 'ClimateTech Global Challenge',
      description: 'Develop data-driven solutions and IoT software to monitor emissions, verify carbon offsets, and empower circular economies.',
      organizer: 'Earth First Foundation & UN Climate Hack',
      themes: ['Sustainability', 'IoT', 'Data Science'],
      problemStatements: [
        {
          title: 'Decentralized Carbon Offset Verification',
          description: 'Leverage satellite data and IoT sensor feeds to verify carbon sequestration claims automatically.',
          category: 'Sustainability',
          difficulty: 'EXPERT',
        },
      ],
      eligibility: 'Open to everyone passionate about planet-positive innovation.',
      requiredSkills: ['Python', 'Data Science', 'Docker', 'React'],
      registrationDeadline: new Date(Date.now() + 25 * 86400000).toISOString(),
      eventStartDate: new Date(Date.now() + 26 * 86400000).toISOString(),
      eventEndDate: new Date(Date.now() + 28 * 86400000).toISOString(),
      prizes: [{ place: '1st Place', amount: '$10,000', description: 'Best Climate Solution' }],
      isPublished: true,
    },
    {
      title: 'HealthBridge Digital Health 2026',
      description: 'Tackle pressing healthcare challenges from intelligent clinical note synthesis to patient triage and mental wellness tracking.',
      organizer: 'BioTech Alliance & Stanford Medicine',
      themes: ['HealthTech', 'AI & Machine Learning', 'Mental Health'],
      problemStatements: [
        {
          title: 'Automated HIPAA Consultation Note Synthesis',
          description: 'Real-time doctor-patient conversation transcription and structured clinical note generation with EHR integration.',
          category: 'HealthTech',
          difficulty: 'HARD',
        },
      ],
      eligibility: 'Developers, medical practitioners, and students.',
      requiredSkills: ['Python', 'FastAPI', 'React', 'Machine Learning'],
      registrationDeadline: new Date(Date.now() + 10 * 86400000).toISOString(),
      eventStartDate: new Date(Date.now() + 11 * 86400000).toISOString(),
      eventEndDate: new Date(Date.now() + 13 * 86400000).toISOString(),
      prizes: [{ place: '1st Place', amount: '$8,000', description: 'Top Health Innovation' }],
      isPublished: true,
    },
    {
      title: 'CyberShield Defenseathon',
      description: 'Strengthen defensive security postures, zero-trust infrastructure, and automated vulnerability remediation pipelines.',
      organizer: 'CyberSec Global & Cloudflare Developers',
      themes: ['Cybersecurity', 'Cloud Architecture', 'DevOps'],
      problemStatements: [
        {
          title: 'Zero-Trust Microservice Anomaly Detection',
          description: 'Continuous runtime behavioral profiling and automated lateral-movement isolation for cloud workloads.',
          category: 'Cybersecurity',
          difficulty: 'HARD',
        },
      ],
      eligibility: 'Security researchers, devops practitioners, and students.',
      requiredSkills: ['Docker', 'Kubernetes', 'Go', 'Security'],
      registrationDeadline: new Date(Date.now() + 12 * 86400000).toISOString(),
      eventStartDate: new Date(Date.now() + 13 * 86400000).toISOString(),
      eventEndDate: new Date(Date.now() + 15 * 86400000).toISOString(),
      prizes: [{ place: '1st Place', amount: '$10,000', description: 'Champion of Defense' }],
      isPublished: true,
    },
    {
      title: 'EduTech Future of Learning',
      description: 'Build interactive learning tools, personalized AI tutors, and gamified collaborative classrooms for the next generation.',
      organizer: 'Khan Academy Community & EdTech Guild',
      themes: ['Education', 'Frontend & Design', 'AI & Machine Learning'],
      problemStatements: [
        {
          title: 'Adaptive Learning Pathways for Neurodiversity',
          description: 'AI tutor that auto-tunes multimodal visual and audio explanations based on student comprehension and focus.',
          category: 'Education',
          difficulty: 'MEDIUM',
        },
      ],
      eligibility: 'High school, undergraduate and graduate students.',
      requiredSkills: ['React', 'JavaScript', 'Node.js', 'Socket.IO'],
      registrationDeadline: new Date(Date.now() + 30 * 86400000).toISOString(),
      eventStartDate: new Date(Date.now() + 31 * 86400000).toISOString(),
      eventEndDate: new Date(Date.now() + 33 * 86400000).toISOString(),
      prizes: [{ place: '1st Place', amount: '$5,000', description: 'EdTech Excellence' }],
      isPublished: true,
    },
    {
      title: 'Web3 & Decentralized Future',
      description: 'Create scalable decentralized applications, privacy-preserving identity protocols, and verifiable smart contract systems.',
      organizer: 'Ethereum Builders Guild & Polygon Labs',
      themes: ['Web3', 'Blockchain', 'Distributed Systems'],
      problemStatements: [
        {
          title: 'Gas-Optimized Cross-Chain Liquidity Rebalancer',
          description: 'Smart contract orchestrator that rebalances liquidity across L2 rollups with minimal slippage and zero-knowledge proofs.',
          category: 'Web3',
          difficulty: 'HARD',
        },
      ],
      eligibility: 'Web3 developers, smart contract auditors, and students.',
      requiredSkills: ['Solidity', 'JavaScript', 'Node.js', 'Cryptography'],
      registrationDeadline: new Date(Date.now() + 18 * 86400000).toISOString(),
      eventStartDate: new Date(Date.now() + 19 * 86400000).toISOString(),
      eventEndDate: new Date(Date.now() + 21 * 86400000).toISOString(),
      prizes: [{ place: '1st Place', amount: '$14,000', description: 'Best Web3 DApp' }],
      isPublished: true,
    },
    {
      title: 'Smart Cities & Urban Mobility',
      description: 'Optimize traffic infrastructure, public transport schedules, and municipal energy distribution using real-time data.',
      organizer: 'Metropolitan Innovation Labs & Siemens Urban',
      themes: ['Smart Cities', 'IoT', 'Transportation'],
      problemStatements: [
        {
          title: 'Dynamic Public Transit Rerouting Engine',
          description: 'Real-time transit rerouting and multi-modal fleet coordination during severe municipal weather events.',
          category: 'Smart Cities',
          difficulty: 'MEDIUM',
        },
      ],
      eligibility: 'Engineers, urban planners, and developers.',
      requiredSkills: ['Python', 'Node.js', 'IoT', 'Docker'],
      registrationDeadline: new Date(Date.now() + 22 * 86400000).toISOString(),
      eventStartDate: new Date(Date.now() + 23 * 86400000).toISOString(),
      eventEndDate: new Date(Date.now() + 25 * 86400000).toISOString(),
      prizes: [{ place: '1st Place', amount: '$7,000', description: 'Smart Mobility Award' }],
      isPublished: true,
    },
    {
      title: 'AgriTech Yield Innovations',
      description: 'Empower farmers with hyper-local weather predictions, soil microbiome analysis, and automated crop disease detection.',
      organizer: 'Global Agriculture Network & John Deere Tech',
      themes: ['Agriculture', 'Data Science', 'Computer Vision'],
      problemStatements: [
        {
          title: 'Edge Computer Vision Crop Blight Scanner',
          description: 'On-device neural network for offline diagnosis of crop diseases using standard smartphone cameras.',
          category: 'Agriculture',
          difficulty: 'HARD',
        },
      ],
      eligibility: 'Agritech enthusiasts, computer vision engineers, and students.',
      requiredSkills: ['Python', 'Computer Vision', 'PyTorch', 'React'],
      registrationDeadline: new Date(Date.now() + 28 * 86400000).toISOString(),
      eventStartDate: new Date(Date.now() + 29 * 86400000).toISOString(),
      eventEndDate: new Date(Date.now() + 31 * 86400000).toISOString(),
      prizes: [{ place: '1st Place', amount: '$6,000', description: 'AgriTech Pioneer' }],
      isPublished: true,
    },
    {
      title: 'SpaceTech Orbital Hackathon',
      description: 'Harness open aerospace telemetry, satellite constellations, and celestial mechanics for orbital safety and discovery.',
      organizer: 'NASA Open Data & European Space Agency Devs',
      themes: ['Aerospace', 'Data Science', 'Physics'],
      problemStatements: [
        {
          title: 'Orbital Debris Trajectory and Collision Predictor',
          description: 'Kinematic simulation tool that forecasts orbital conjunctions and computes optimal avoidance thruster burns.',
          category: 'Aerospace',
          difficulty: 'EXPERT',
        },
      ],
      eligibility: 'Aerospace enthusiasts, software developers, and researchers.',
      requiredSkills: ['Python', 'Data Science', 'Mathematics', 'Docker'],
      registrationDeadline: new Date(Date.now() + 35 * 86400000).toISOString(),
      eventStartDate: new Date(Date.now() + 36 * 86400000).toISOString(),
      eventEndDate: new Date(Date.now() + 38 * 86400000).toISOString(),
      prizes: [{ place: '1st Place', amount: '$20,000', description: 'Orbital Innovation Prize' }],
      isPublished: true,
      isFeatured: true,
    },
    // 11. UNPUBLISHED Draft Hackathon (to verify draft visibility protection)
    {
      title: 'Internal Confidential Hackathon 2026',
      description: 'Confidential unreleased internal company hackathon that must only be visible to Admins.',
      organizer: 'HackForge Internal Engineering',
      themes: ['Internal', 'Research'],
      problemStatements: [
        {
          title: 'Internal Platform Stress Testing',
          description: 'End-to-end chaos engineering and resilience testing for microservices.',
          category: 'Internal',
          difficulty: 'MEDIUM',
        },
      ],
      eligibility: 'Employees only.',
      requiredSkills: ['Node.js'],
      registrationDeadline: new Date(Date.now() + 40 * 86400000).toISOString(),
      eventStartDate: new Date(Date.now() + 41 * 86400000).toISOString(),
      eventEndDate: new Date(Date.now() + 43 * 86400000).toISOString(),
      isPublished: false,
    },
  ];

  const createdHackathons = [];
  for (const h of hackathonsData) {
    const res = await api('/api/hackathons', 'POST', h, adminAuth.token);
    const hackathon = res.data.hackathon || res.data.data;
    if (res.status === 201 && hackathon) {
      createdHackathons.push(hackathon);
      console.log(`  ✅ [${h.isPublished ? 'PUBLISHED' : 'DRAFT'}] "${h.title}" (ID: ${hackathon._id})`);
    } else {
      console.error(`  ❌ Failed to create "${h.title}":`, res.data);
    }
  }

  // 4. Create Test Teams, Join Requests & Mentorship Workflow
  console.log('\n▶ [4/4] Setting up Team Formation, Join Request and Mentor Matching Data...');
  // Find published hackathon from created or fetch existing
  let primaryHackathon = createdHackathons.find((h) => h.isPublished);
  if (!primaryHackathon) {
    const listRes = await api('/api/hackathons?limit=10');
    primaryHackathon = (listRes.data.hackathons || listRes.data.data || [])[0];
  }
  const leader = provisionedUsers.find((u) => u.roleDescription === 'Team Leader');
  const bob = provisionedUsers.find((u) => u.name.includes('Bob'));
  const charlie = provisionedUsers.find((u) => u.name.includes('Charlie'));
  const mentor = provisionedUsers.find((u) => u.roleDescription === 'Senior Technical Mentor');

  let teamId = null;
  const teamRes = await api(
    '/api/teams',
    'POST',
    {
      name: 'Team Nexus AI',
      description: 'Developing multi-modal autonomous incident response for smart cities and disaster management.',
      hackathonId: primaryHackathon._id,
      requiredSkills: ['React', 'Node.js', 'Python', 'Gemini API'],
      maximumMembers: 4,
    },
    leader.token
  );

  const team = teamRes.data.team || teamRes.data.data;
  if ((teamRes.status === 201 || teamRes.status === 200) && team) {
    teamId = team._id || team.id;
    console.log(`  ✅ Team Created: "${team.name}" (ID: ${teamId}) by ${leader.name}`);

    // Bob sends a join request to Team Nexus AI
    const joinRes = await api(
      `/api/teams/${teamId}/join-requests`,
      'POST',
      {
        message: 'Hi Alice! I have 4 years of expert React and UI skills, would love to build the frontend dashboard for Team Nexus AI!',
      },
      bob.token
    );
    console.log(`  ✅ Join Request submitted by Bob Frontend: status HTTP ${joinRes.status}`);

    // Team Leader sends an invitation to Charlie Backend
    const invRes = await api(
      `/api/teams/${teamId}/invitations`,
      'POST',
      {
        inviteeId: charlie.id,
        message: 'Hi Charlie, we need your Kafka & distributed backend expertise for our real-time streaming pipeline!',
      },
      leader.token
    );
    console.log(`  ✅ Team Invitation sent to Charlie Backend: status HTTP ${invRes.status}`);

    // Team Leader requests mentorship from Marcus Mentor
    const mentorReqRes = await api(
      '/api/matching/mentor-requests',
      'POST',
      {
        teamId,
        mentorId: mentor.id,
        domain: 'AI & Machine Learning',
        message: 'Hello Marcus! We are designing our multi-agent architecture and would value your guidance on scaling LLM prompt orchestration.',
      },
      leader.token
    );
    console.log(`  ✅ Mentorship Request sent to Marcus Mentor: status HTTP ${mentorReqRes.status}`);
  } else {
    console.warn('  ⚠️ Team creation returned:', teamRes.status, teamRes.data);
  }

  console.log('\n========================================================================');
  console.log('🎉 TEST DATA SEEDING COMPLETE');
  console.log('========================================================================\n');
}

main().catch((err) => {
  console.error('Fatal error during seeding:', err);
  process.exit(1);
});
