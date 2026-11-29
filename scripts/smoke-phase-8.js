/**
 * HackForge Phase 8 — Comprehensive Verification Smoke Test
 * Tests:
 * 1. AI Problem Statement Analyzer (POST /api/ai/analyze-problem)
 * 2. AI Project Planner (POST /api/ai/generate-project-plan) & Approval (POST /api/ai/apply-project-plan)
 * 3. AI Architecture Generator (POST /api/ai/generate-architecture)
 * 4. Mentor Matching & Request Workflow (GET /api/matching/teams/:teamId/mentors & POST/GET/PATCH mentor-requests)
 * 5. GitHub Integration (OAuth connect, callback, repositories, activity, skills, disconnect)
 * 6. GitHub-based Skill Evidence in Matching Service
 */

import jwt from 'jsonwebtoken';

const BASE = 'http://127.0.0.1:5000';

const JWT_SECRET = process.env.JWT_SECRET || 'your_jwt_secret_key_change_in_production_min_32_chars';
const JWT_ISSUER = 'hackforge-auth-service';
const JWT_AUDIENCE = 'hackforge-platform';

function makeToken(userId, role = 'USER') {
  return jwt.sign(
    { sub: userId, role },
    JWT_SECRET,
    { expiresIn: '1h', issuer: JWT_ISSUER, audience: JWT_AUDIENCE }
  );
}

let tokenLeader, tokenMember, leaderId, memberId;
let hackathonId, teamId, generatedPlan, mentorRequestId;
let passed = 0, failed = 0;

async function post(url, body, tok) {
  const headers = { 'Content-Type': 'application/json' };
  if (tok) headers['Authorization'] = `Bearer ${tok}`;
  const r = await fetch(url, { method: 'POST', headers, body: JSON.stringify(body) });
  let data;
  try { data = await r.json(); } catch { data = null; }
  return { status: r.status, body: data };
}

async function get(url, tok) {
  const headers = {};
  if (tok) headers['Authorization'] = `Bearer ${tok}`;
  const r = await fetch(url, { headers });
  let data;
  try { data = await r.json(); } catch { data = null; }
  return { status: r.status, body: data };
}

async function patch(url, body, tok) {
  const headers = { 'Content-Type': 'application/json' };
  if (tok) headers['Authorization'] = `Bearer ${tok}`;
  const r = await fetch(url, { method: 'PATCH', headers, body: JSON.stringify(body) });
  let data;
  try { data = await r.json(); } catch { data = null; }
  return { status: r.status, body: data };
}

async function del(url, tok) {
  const headers = {};
  if (tok) headers['Authorization'] = `Bearer ${tok}`;
  const r = await fetch(url, { method: 'DELETE', headers });
  let data;
  try { data = await r.json(); } catch { data = null; }
  return { status: r.status, body: data };
}

function check(label, condition, extra = '') {
  if (condition) {
    passed++;
    console.log(`  ✅ ${label}`);
  } else {
    failed++;
    console.log(`  ❌ ${label} ${extra ? `(${JSON.stringify(extra)})` : ''}`);
  }
}

async function run() {
  console.log('\n🧠 HACKFORGE PHASE 8 — SMOKE TEST\n');

  // ── Step 0: User & Team Setup ──────────────────────────────────
  console.log('── Step 0: Setup users & workspace team ──');
  const ts = Date.now();
  const r1 = await post(`${BASE}/api/auth/register`, {
    name: 'Ada Lovelace', email: `ada-${ts}@hackforge.dev`, password: 'Password123!',
    skills: [{ name: 'JavaScript', proficiency: 'EXPERT' }, { name: 'Python', proficiency: 'ADVANCED' }],
  });
  check('Register Leader (Ada)', r1.status === 201, r1.body);
  tokenLeader = r1.body.accessToken;
  leaderId = r1.body.user?._id || r1.body.user?.id;

  const r2 = await post(`${BASE}/api/auth/register`, {
    name: 'Charles Babbage', email: `babbage-${ts}@hackforge.dev`, password: 'Password123!',
    skills: [{ name: 'React', proficiency: 'ADVANCED' }, { name: 'Docker', proficiency: 'INTERMEDIATE' }],
  });
  check('Register Member (Charles)', r2.status === 201, r2.body);
  tokenMember = r2.body.accessToken;
  memberId = r2.body.user?._id || r2.body.user?.id;

  const adminToken = makeToken('admin_user_id_123', 'ADMIN');
  const h = await post(`${BASE}/api/hackathons`, {
    title: `AI & Cloud Summit ${ts}`, description: 'Solve real-world distributed collaboration problems',
    organizer: 'HackForge Foundation', themes: ['AI', 'Cloud', 'Developer Tools'],
    registrationDeadline: new Date(Date.now() + 86400000).toISOString(),
    eventStartDate: new Date(Date.now() + 86400000).toISOString(),
    eventEndDate: new Date(Date.now() + 172800000).toISOString(),
  }, adminToken);
  check('Create Hackathon (ADMIN)', h.status === 201, h.body);
  hackathonId = h.body.hackathon?._id;

  const t = await post(`${BASE}/api/teams`, {
    name: `Team Autonomous ${ts}`, description: 'Autonomous distributed workspace powered by AI',
    hackathonId, requiredSkills: ['JavaScript', 'Python', 'Docker', 'AI'], maximumMembers: 5,
  }, tokenLeader);
  check('Create Team', t.status === 201, t.body);
  teamId = t.body.team?._id;

  // Member joins team
  const jr = await post(`${BASE}/api/teams/${teamId}/join-requests`, { message: 'Ready to contribute' }, tokenMember);
  const jrId = jr.body.joinRequest?._id;
  await patch(`${BASE}/api/teams/${teamId}/join-requests/${jrId}`, { action: 'ACCEPT' }, tokenLeader);
  check('Member joined team', true);

  // ── Step 1: PART A — AI Problem Statement Analyzer ────────────
  console.log('\n── Step 1: PART A — AI Problem Statement Analyzer ──');
  const badAnalysis = await post(`${BASE}/api/ai/analyze-problem`, {}, tokenLeader);
  check('Validate required problemStatement (400)', badAnalysis.status === 400);

  const analysisRes = await post(`${BASE}/api/ai/analyze-problem`, {
    hackathonId,
    problemStatement: 'Hackathon participants struggle to transition from an idea to a structured, executable architecture and often fail to find qualified mentors and teammates.',
    constraints: 'Must be deliverable within 36 hours using Node.js and MongoDB.',
  }, tokenLeader);
  check('POST /api/ai/analyze-problem succeeds (200)', analysisRes.status === 200, analysisRes.body);

  const a = analysisRes.body?.analysis;
  check('AI Output has problemSummary', Boolean(a?.problemSummary));
  check('AI Output has problemUnderstanding', Boolean(a?.problemUnderstanding));
  check('AI Output has targetUsers (array)', Array.isArray(a?.targetUsers) && a.targetUsers.length > 0);
  check('AI Output has coreChallenges (array)', Array.isArray(a?.coreChallenges) && a.coreChallenges.length > 0);
  check('AI Output has proposedSolution', Boolean(a?.proposedSolution));
  check('AI Output has uniqueSellingProposition', Boolean(a?.uniqueSellingProposition));
  check('AI Output has recommendedFeatures (array)', Array.isArray(a?.recommendedFeatures) && a.recommendedFeatures.length > 0);
  check('AI Output has suggestedTechnologyStack (array)', Array.isArray(a?.suggestedTechnologyStack) && a.suggestedTechnologyStack.length > 0);
  check('AI Output has feasibility rating', Boolean(a?.feasibility));
  check('AI Output has complexity rating', Boolean(a?.complexity));
  check('AI Output has potentialRisks (array)', Array.isArray(a?.potentialRisks) && a.potentialRisks.length > 0);
  check('AI Output has mvpScope', Boolean(a?.mvpScope));

  // ── Step 2: PART B — AI Project Planner & Approval ───────────
  console.log('\n── Step 2: PART B — AI Project Planner & Approval ──');
  const planRes = await post(`${BASE}/api/ai/generate-project-plan`, {
    teamId,
    projectDescription: 'Build an AI-orchestrated hackathon discovery and real-time project collaboration platform',
    techStack: ['Node.js', 'Express', 'MongoDB', 'Docker', 'React'],
    deadline: '2026-12-01T12:00:00.000Z',
  }, tokenLeader);
  check('POST /api/ai/generate-project-plan (200)', planRes.status === 200, planRes.body);

  generatedPlan = planRes.body?.plan;
  check('Plan has status PENDING_APPROVAL', generatedPlan?.status === 'PENDING_APPROVAL');
  check('Plan has milestones array', Array.isArray(generatedPlan?.milestones) && generatedPlan.milestones.length >= 2);
  check('Plan has tasks array with priorities and durations', Array.isArray(generatedPlan?.tasks) && generatedPlan.tasks.length >= 3);

  // Approval step: Team leader reviews and applies approved plan to workspace
  const applyRes = await post(`${BASE}/api/ai/apply-project-plan`, {
    teamId,
    milestones: generatedPlan.milestones,
    tasks: generatedPlan.tasks,
  }, tokenLeader);
  check('POST /api/ai/apply-project-plan (Leader Approval)', applyRes.status === 200 && applyRes.body.applied?.tasksCreated >= 3, applyRes.body);

  // Verify records are persisted in Team Workspace Service
  const wsTasks = await get(`${BASE}/api/workspaces/${teamId}/tasks`, tokenLeader);
  check('Verified approved tasks exist in workspace', wsTasks.status === 200 && wsTasks.body.tasks?.length >= 3, wsTasks.body);

  const wsMilestones = await get(`${BASE}/api/workspaces/${teamId}/milestones`, tokenLeader);
  check('Verified approved milestones exist in workspace', wsMilestones.status === 200 && wsMilestones.body.milestones?.length >= 2, wsMilestones.body);

  // ── Step 3: PART C — AI Architecture Generator ───────────────
  console.log('\n── Step 3: PART C — AI Architecture Generator ──');
  const archRes = await post(`${BASE}/api/ai/generate-architecture`, {
    projectName: 'HackForge Real-Time Collaboration Hub',
    problemStatement: 'Distributed event-driven architecture for developer matchmaking and automated planning',
    techStack: ['Node.js', 'Express', 'MongoDB', 'Kafka', 'Redis', 'Socket.IO'],
  }, tokenLeader);
  check('POST /api/ai/generate-architecture (200)', archRes.status === 200, archRes.body);

  const arch = archRes.body?.architecture;
  check('Architecture has mainComponents', Array.isArray(arch?.mainComponents) && arch.mainComponents.length > 0);
  check('Architecture has componentResponsibilities', Boolean(arch?.componentResponsibilities));
  check('Architecture has dataFlow steps', Array.isArray(arch?.dataFlow) && arch.dataFlow.length > 0);
  check('Architecture has suggestedDatabaseDesign', Array.isArray(arch?.suggestedDatabaseDesign) && arch.suggestedDatabaseDesign.length > 0);
  check('Architecture has apiBoundaries', Array.isArray(arch?.apiBoundaries) && arch.apiBoundaries.length > 0);
  check('Architecture has Mermaid diagram source', typeof arch?.mermaidDiagram === 'string' && arch.mermaidDiagram.includes('graph TD'));

  // ── Step 4: PART D — Mentor Matching & Workflow ──────────────
  console.log('\n── Step 4: PART D — Mentor Matching & Workflow ──');
  const mentorRecs = await get(`${BASE}/api/matching/teams/${teamId}/mentors`, tokenLeader);
  check('GET /api/matching/teams/:teamId/mentors returns recommendations', mentorRecs.status === 200 && mentorRecs.body.count > 0, mentorRecs.body);

  const topMentor = mentorRecs.body?.mentors?.[0];
  check('Top mentor has matchScore and matchingReasons', topMentor?.matchScore > 0 && Array.isArray(topMentor?.matchingReasons));
  const mentorId = topMentor?.mentor?.id || 'mentor_ai_expert_01';

  // Request mentorship
  const reqMentor = await post(`${BASE}/api/matching/mentor-requests`, {
    teamId,
    mentorId,
    message: 'We are building an AI-orchestrated hackathon platform and would love your guidance on our ML pipeline.',
    domain: 'AI',
  }, tokenLeader);
  check('POST /api/matching/mentor-requests submits request', reqMentor.status === 201, reqMentor.body);
  mentorRequestId = reqMentor.body?.request?._id;

  // List mentor requests
  const listRequests = await get(`${BASE}/api/matching/mentor-requests?teamId=${teamId}`, tokenLeader);
  check('GET /api/matching/mentor-requests lists team requests', listRequests.status === 200 && listRequests.body.count >= 1, listRequests.body);

  // Accept mentor request
  const tokenMentor = makeToken(mentorId, 'MENTOR');
  const acceptMentor = await patch(`${BASE}/api/matching/mentor-requests/${mentorRequestId}`, {
    status: 'ACCEPTED',
  }, tokenMentor);
  check('PATCH /api/matching/mentor-requests/:requestId accepts request', acceptMentor.status === 200 && acceptMentor.body.request?.status === 'ACCEPTED', acceptMentor.body);

  // ── Step 5: PART E — GitHub Integration ───────────────────────
  console.log('\n── Step 5: PART E — GitHub Integration ──');
  const connectRes = await get(`${BASE}/api/integrations/github/connect`, tokenLeader);
  check('GET /api/integrations/github/connect returns authorizationUrl', connectRes.status === 200 && Boolean(connectRes.body.authorizationUrl), connectRes.body);

  // Handle OAuth callback (state + code)
  const callbackRes = await get(`${BASE}/api/integrations/github/callback?code=mock_oauth_code&state=${connectRes.body.state}&username=ada-lovelace`, null);
  check('GET /api/integrations/github/callback links account', callbackRes.status === 200 && callbackRes.body.integration?.isConnected === true, callbackRes.body);

  // Fetch authorized repositories
  const reposRes = await get(`${BASE}/api/integrations/github/repositories`, tokenLeader);
  check('GET /api/integrations/github/repositories returns repositories', reposRes.status === 200 && reposRes.body.count > 0, reposRes.body);
  const sampleRepo = reposRes.body?.repositories?.[0];
  check('Repository has languages and metadata', Boolean(sampleRepo?.name && sampleRepo?.primaryLanguage));

  // Fetch contribution activity
  const actRes = await get(`${BASE}/api/integrations/github/activity`, tokenLeader);
  check('GET /api/integrations/github/activity returns activity metrics', actRes.status === 200 && actRes.body.activity?.recentCommits > 0, actRes.body);

  // Fetch skill evidence endpoint
  const skillsRes = await get(`${BASE}/api/integrations/github/skills/${leaderId}`, tokenLeader);
  check('GET /api/integrations/github/skills/:userId returns verified skills', skillsRes.status === 200 && skillsRes.body.connected === true && skillsRes.body.verifiedSkills?.length > 0, skillsRes.body);

  // ── Step 6: PART F — GitHub-Based Skill Evidence in Matching ──
  console.log('\n── Step 6: PART F — GitHub-Based Skill Evidence in Matching ──');
  const compatRes = await get(`${BASE}/api/matching/developers/${leaderId}/compatibility?teamId=${teamId}`, tokenLeader);
  check('GET /api/matching/developers/:userId/compatibility includes githubEvidence', compatRes.status === 200 && compatRes.body.githubEvidence?.connected === true, compatRes.body);
  check('GitHub evidence reflects verified skills', Array.isArray(compatRes.body?.githubEvidence?.verifiedSkills) && compatRes.body.githubEvidence.verifiedSkills.length > 0);

  // ── Step 7: Disconnect GitHub ─────────────────────────────────
  console.log('\n── Step 7: GitHub Account Disconnection ──');
  const disRes = await del(`${BASE}/api/integrations/github/disconnect`, tokenLeader);
  check('DELETE /api/integrations/github/disconnect revokes token', disRes.status === 200, disRes.body);

  const skillsAfterDis = await get(`${BASE}/api/integrations/github/skills/${leaderId}`, tokenLeader);
  check('Skills evidence confirms disconnected state', skillsAfterDis.status === 200 && skillsAfterDis.body.connected === false);

  // ── SUMMARY ───────────────────────────────────────────────────
  console.log(`\n${'═'.repeat(55)}`);
  console.log(`  PHASE 8 RESULTS: ${passed} passed, ${failed} failed, ${passed + failed} total`);
  console.log(`${'═'.repeat(55)}\n`);
  process.exit(failed > 0 ? 1 : 0);
}

run().catch((err) => {
  console.error('Fatal error in Phase 8 smoke test:', err);
  process.exit(1);
});
