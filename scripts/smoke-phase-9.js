/**
 * HackForge Phase 9 Smoke Test Suite
 * Validates:
 * - AI Document Generation Endpoints (Part B)
 * - Team Workspace Submission Centre (Part C)
 * - Complete User Journey via API Gateway (:5000)
 */

import jwt from 'jsonwebtoken';

const GATEWAY_URL = 'http://127.0.0.1:5000';
const JWT_SECRET = 'your_jwt_secret_key_change_in_production_min_32_chars';

function makeToken(userId, role = 'USER') {
  return jwt.sign(
    { sub: userId, role, email: `${userId}@example.com` },
    JWT_SECRET,
    { issuer: 'hackforge-auth-service', audience: 'hackforge-platform', expiresIn: '1h' }
  );
}

let passed = 0;
let failed = 0;

function assert(condition, message) {
  if (condition) {
    console.log(`  ✅ PASS: ${message}`);
    passed++;
  } else {
    console.error(`  ❌ FAIL: ${message}`);
    failed++;
  }
}

async function request(path, options = {}) {
  const url = `${GATEWAY_URL}${path}`;
  const res = await fetch(url, options);
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data };
}

async function run() {
  console.log('================================================================');
  console.log('🚀 HACKFORGE PHASE 9: SMOKE TEST SUITE');
  console.log('================================================================\n');

  const leaderId = `smoke9_leader_${Date.now()}`;
  const leaderToken = makeToken(leaderId);
  const authHeaders = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${leaderToken}`,
  };

  // ─── 1. Gateway Health ────────────────────────────────────────────────────────
  console.log('--- 1. Gateway Health Probes ---');
  const gwHealth = await request('/health');
  assert(gwHealth.status === 200 && gwHealth.data?.status === 'healthy', 'API Gateway is healthy');

  // ─── 2. Part B: AI Document Generation ────────────────────────────────────────
  console.log('\n--- 2. PART B: AI Document Generation Endpoints ---');

  const docPayload = {
    projectDescription: 'Distributed AI-driven hackathon acceleration and team collaboration platform.',
    techStack: ['React', 'Express', 'Kafka', 'MongoDB'],
    context: 'Focus on high scalability and 3-minute pitch timing',
  };

  const abstractRes = await request('/api/ai/generate-abstract', {
    method: 'POST',
    headers: authHeaders,
    body: JSON.stringify(docPayload),
  });
  assert(abstractRes.status === 200 && abstractRes.data.content, 'POST /api/ai/generate-abstract generates content');

  const readmeRes = await request('/api/ai/generate-readme', {
    method: 'POST',
    headers: authHeaders,
    body: JSON.stringify(docPayload),
  });
  assert(readmeRes.status === 200 && readmeRes.data.content, 'POST /api/ai/generate-readme generates content');

  const docsRes = await request('/api/ai/generate-docs', {
    method: 'POST',
    headers: authHeaders,
    body: JSON.stringify(docPayload),
  });
  assert(docsRes.status === 200 && docsRes.data.content, 'POST /api/ai/generate-docs generates content');

  const presRes = await request('/api/ai/generate-presentation', {
    method: 'POST',
    headers: authHeaders,
    body: JSON.stringify(docPayload),
  });
  assert(presRes.status === 200 && presRes.data.content, 'POST /api/ai/generate-presentation generates content');

  const demoRes = await request('/api/ai/generate-demo-script', {
    method: 'POST',
    headers: authHeaders,
    body: JSON.stringify(docPayload),
  });
  assert(demoRes.status === 200 && demoRes.data.content, 'POST /api/ai/generate-demo-script generates content');

  // ─── 3. Part C: Workspace Submission Centre ──────────────────────────────────
  console.log('\n--- 3. PART C: Workspace Submission Centre ---');

  // Find or create a hackathon first
  const adminToken = makeToken('admin_user_smoke9', 'ADMIN');
  let hackathonId;
  const existingH = await request('/api/hackathons');
  if (existingH.data?.hackathons?.length > 0) {
    hackathonId = existingH.data.hackathons[0]._id;
  } else {
    const newH = await request('/api/hackathons', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        title: `Smoke9 Hackathon ${Date.now()}`,
        description: 'Automated test hackathon',
        organizer: 'Smoke9',
        themes: ['AI', 'Web3'],
        registrationDeadline: new Date(Date.now() + 86400000).toISOString(),
        eventStartDate: new Date(Date.now() + 86400000).toISOString(),
        eventEndDate: new Date(Date.now() + 172800000).toISOString(),
      }),
    });
    hackathonId = newH.data?.hackathon?._id;
  }

  // Create team
  const teamRes = await request('/api/teams', {
    method: 'POST',
    headers: authHeaders,
    body: JSON.stringify({
      name: `Submission Squad ${Date.now()}`,
      description: 'Building the ultimate submission',
      requiredSkills: ['React', 'Node.js'],
      maximumMembers: 4,
      hackathonId,
    }),
  });
  assert(teamRes.status === 201 && teamRes.data?.team, 'Created test team for workspace submission');
  const teamId = teamRes.data?.team?._id || teamRes.data?.team?.id;

  // GET submission (should return draft)
  const getSubRes = await request(`/api/workspaces/${teamId}/submission`, {
    headers: authHeaders,
  });
  assert(
    getSubRes.status === 200 && getSubRes.data?.submission?.status === 'DRAFT',
    'GET /api/workspaces/:teamId/submission retrieves initial DRAFT submission'
  );

  // PATCH submission (update deliverables)
  const patchSubRes = await request(`/api/workspaces/${teamId}/submission`, {
    method: 'PATCH',
    headers: authHeaders,
    body: JSON.stringify({
      projectTitle: 'HackForge Autonomous Platform',
      projectDescription: 'Distributed hackathon operating system',
      repositoryUrl: 'https://github.com/adiii637/HACKFORGE',
      demoVideoUrl: 'https://youtu.be/demo123',
      presentationUrl: 'https://slides.google.com/deck123',
      deployedUrl: 'https://hackforge.dev',
      techStack: ['React', 'Express', 'Kafka'],
    }),
  });
  assert(
    patchSubRes.status === 200 &&
      patchSubRes.data?.submission?.projectTitle === 'HackForge Autonomous Platform',
    'PATCH /api/workspaces/:teamId/submission updates deliverables'
  );

  // POST submission submit (Finalize submission as Leader)
  const submitRes = await request(`/api/workspaces/${teamId}/submission/submit`, {
    method: 'POST',
    headers: authHeaders,
  });
  assert(
    submitRes.status === 200 && submitRes.data?.submission?.status === 'SUBMITTED',
    'POST /api/workspaces/:teamId/submission/submit marks submission SUBMITTED'
  );

  // Verify non-leader cannot finalize submission
  const nonLeaderId = `smoke9_member_${Date.now()}`;
  const nonLeaderToken = makeToken(nonLeaderId);
  const badSubmitRes = await request(`/api/workspaces/${teamId}/submission/submit`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${nonLeaderToken}`,
    },
  });
  assert(
    badSubmitRes.status === 403,
    'POST /api/workspaces/:teamId/submission/submit rejects non-leader with 403 Forbidden'
  );

  // ─── 4. End-to-End User Journey Verification ─────────────────────────────────
  console.log('\n--- 4. End-to-End User Journey Flow ---');

  // Discovery: Hackathons list
  const hackList = await request('/api/hackathons');
  assert(hackList.status === 200, 'GET /api/hackathons returns public hackathon listing');

  // AI Problem Analysis
  const aiProblem = await request('/api/ai/analyze-problem', {
    method: 'POST',
    headers: authHeaders,
    body: JSON.stringify({
      problemStatement: 'Automated AI judging and team orchestration for distributed hackathons.',
    }),
  });
  assert(aiProblem.status === 200 && aiProblem.data?.analysis, 'POST /api/ai/analyze-problem analyzes problem statement');

  // AI Architecture Generator
  const aiArch = await request('/api/ai/generate-architecture', {
    method: 'POST',
    headers: authHeaders,
    body: JSON.stringify({
      projectName: 'HackForge System',
      problemStatement: 'Distributed hackathon platform',
      techStack: ['React', 'Express', 'MongoDB'],
    }),
  });
  assert(aiArch.status === 200 && aiArch.data?.architecture?.mermaidDiagram, 'POST /api/ai/generate-architecture produces Mermaid diagram');

  // AI Project Planner
  const aiPlan = await request('/api/ai/generate-project-plan', {
    method: 'POST',
    headers: authHeaders,
    body: JSON.stringify({
      teamId,
      projectDescription: 'Distributed hackathon platform sprint',
      techStack: ['React', 'Express'],
    }),
  });
  assert(aiPlan.status === 200 && aiPlan.data?.plan, 'POST /api/ai/generate-project-plan generates sprint plan');

  // Apply Project Plan
  const applyPlan = await request('/api/ai/apply-project-plan', {
    method: 'POST',
    headers: authHeaders,
    body: JSON.stringify({
      teamId,
      milestones: aiPlan.data?.plan?.milestones?.slice(0, 2) || [],
      tasks: aiPlan.data?.plan?.tasks?.slice(0, 3) || [],
    }),
  });
  assert(applyPlan.status === 200 && applyPlan.data?.applied?.tasksCreated >= 0, 'POST /api/ai/apply-project-plan applies plan to workspace');

  // Workspace Progress
  const progressRes = await request(`/api/workspaces/${teamId}/progress`, {
    headers: authHeaders,
  });
  assert(progressRes.status === 200, 'GET /api/workspaces/:teamId/progress returns real-time sprint metrics');

  console.log('\n================================================================');
  console.log(`Phase 9 Smoke Test Results: ${passed} PASSED, ${failed} FAILED`);
  console.log('================================================================\n');

  if (failed > 0) {
    process.exit(1);
  }
}

run().catch((err) => {
  console.error('Smoke test suite failed with error:', err);
  process.exit(1);
});
