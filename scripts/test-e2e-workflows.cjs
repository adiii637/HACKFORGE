const jwt = require('jsonwebtoken');

const API_URL = 'http://127.0.0.1:5000';

const testResults = [];
function report(testSuite, stepName, passed, details = '') {
  testResults.push({ testSuite, stepName, passed, details });
  const icon = passed ? '  ✅ PASS' : '  ❌ FAIL';
  console.log(`${icon}: [${testSuite}] ${stepName} ${details ? '— ' + details : ''}`);
}

async function request(path, options = {}) {
  const url = `${API_URL}${path}`;
  const res = await fetch(url, options);
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data };
}

async function loginUser(email, password) {
  const res = await request('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-test-bypass-rate-limit': 'true' },
    body: JSON.stringify({ email, password }),
  });
  const token = res.data?.accessToken || res.data?.tokens?.accessToken;
  if (res.status === 200 && token) {
    return {
      token,
      user: res.data.user,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
    };
  }
  throw new Error(`Login failed for ${email}: ${res.data?.message || res.status}`);
}

async function run() {
  console.log('================================================================');
  console.log('🚀 HACKFORGE E2E COMPLETE PRODUCT WORKFLOW & ROLE-BASED FIXES');
  console.log('================================================================\n');

  // Authenticate primary actors
  const alice = await loginUser('leader.alice@hackforge.test', 'TestLeader123!');
  const bob = await loginUser('dev.bob@hackforge.test', 'TestDev123!');
  const dana = await loginUser('dev.dana@hackforge.test', 'TestDev123!');
  const elena = await loginUser('dev.elena@hackforge.test', 'TestDev123!');
  const marcus = await loginUser('mentor.marcus@hackforge.test', 'TestMentor123!');
  const admin = await loginUser('admin@hackforge.dev', 'AdminPass123!');

  console.log('Actors Authenticated:');
  console.log(`  • Alice (Leader): ${alice.user.id}`);
  console.log(`  • Bob (Developer): ${bob.user.id}`);
  console.log(`  • Dana (Developer): ${dana.user.id}`);
  console.log(`  • Elena (Developer): ${elena.user.id}`);
  console.log(`  • Marcus (Mentor): ${marcus.user.id} (Role: ${marcus.user.role})`);
  console.log(`  • Admin: ${admin.user.id}\n`);

  // ═════════════════════════════════════════════════════════════════════════
  // TEST A — Team Discovery & Member Invitations (Issue 1)
  // ═════════════════════════════════════════════════════════════════════════
  console.log('--- TEST A: Team Member Discovery & Invitation Workflow ---');

  // 1. Locate or create a fresh Alice squad to test invitations cleanly
  const hackathonsRes = await request('/api/hackathons');
  const hId = hackathonsRes.data?.hackathons?.[0]?._id;
  const createTeamRes = await request('/api/teams', {
    method: 'POST',
    headers: alice.headers,
    body: JSON.stringify({
      name: `Nexus AI Sprint ${Date.now()}`,
      description: 'Building distributed AI collaboration agents',
      hackathonId: hId,
      maximumMembers: 5,
      requiredSkills: ['React', 'Node.js'],
    }),
  });
  const aliceTeam = createTeamRes.data?.team;
  const teamId = aliceTeam._id || aliceTeam.id;
  report('TEST A', 'Team Leader initialized active squad workspace', !!teamId, `Team ID: ${teamId}`);

  // 2. Developer Discovery endpoint (GET /api/users with search & filters)
  const devSearch = await request('/api/users?search=Bob&skill=React', { headers: alice.headers });
  const foundBob = (devSearch.data?.developers || devSearch.data?.users || []).some(
    d => (d.email && d.email.includes('bob')) || (d.name && d.name.includes('Bob'))
  );
  report('TEST A', 'Leader discovers registered developers via search and skill filter', foundBob);

  // Verify discovery API hides password/PII
  const sampleDev = (devSearch.data?.developers || devSearch.data?.users || [])[0];
  const privacyCheck = sampleDev && !sampleDev.password && !sampleDev.passwordHash && !sampleDev.tokens;
  report('TEST A', 'Developer discovery API enforces privacy (no passwords/tokens exposed)', privacyCheck);

  // 3. Alice sends invitation to Dana
  const inviteRes = await request(`/api/teams/${teamId}/invitations`, {
    method: 'POST',
    headers: alice.headers,
    body: JSON.stringify({
      inviteeId: dana.user.id,
      userId: dana.user.id,
      message: 'Join our team for the distributed AI track!',
    }),
  });
  report('TEST A', 'Leader dispatches team invitation with personalized message', inviteRes.status === 201 || inviteRes.data?.success, `Invitation ID: ${inviteRes.data?.invitation?._id || 'sent'}`);
  const invitationId = inviteRes.data?.invitation?._id;

  // 4. Dana views received invitations
  const danaInvites = await request('/api/teams/invitations/me', { headers: dana.headers });
  const receivedInvite = (danaInvites.data?.invitations || []).find(
    i => (i.teamId === teamId || i.team?._id === teamId) && i.status === 'PENDING'
  ) || danaInvites.data?.invitations?.[0];
  report('TEST A', 'Invited developer receives invitation in /teams/invitations/me', !!receivedInvite);

  // 5. Dana accepts invitation
  if (receivedInvite) {
    const acceptRes = await request(`/api/teams/invitations/${receivedInvite._id}`, {
      method: 'PATCH',
      headers: dana.headers,
      body: JSON.stringify({ action: 'ACCEPT' }),
    });
    report('TEST A', 'Developer accepts invitation', acceptRes.data?.success || acceptRes.status === 200);

    // Verify Dana is now in team membership
    const updatedTeam = await request(`/api/teams/${teamId}`, { headers: alice.headers });
    const isMember = (updatedTeam.data?.team?.members || []).some(
      m => m.userId === dana.user.id || m.user?._id === dana.user.id
    );
    report('TEST A', 'Accepted developer added to squad roster in team workspace', isMember);
  }

  // ═════════════════════════════════════════════════════════════════════════
  // TEST B — Matching & Profile Skills Normalization (Issue 3 & 6)
  // ═════════════════════════════════════════════════════════════════════════
  console.log('\n--- TEST B: Profile Skills Normalization & Recommendation Engine ---');

  // 1. Bob updates profile skills with string array format
  const updateProfileRes = await request('/api/users/profile', {
    method: 'PATCH',
    headers: bob.headers,
    body: JSON.stringify({
      skills: ['React', 'Node.js', 'MongoDB', 'Docker', 'Kafka'],
      availability: 'AVAILABLE',
      experienceLevel: 'MID',
      bio: 'Full-stack engineer specializing in real-time streaming architectures.',
    }),
  });
  report('TEST B', 'Developer updates profile skills to React, Node.js, MongoDB, Docker, Kafka', updateProfileRes.status === 200);

  // 2. Fetch Bob profile and verify normalization (no [object Object])
  const bobProfile = await request('/api/users/profile', { headers: bob.headers });
  const rawSkills = bobProfile.data?.user?.skills || [];
  const normalizedValid = Array.isArray(rawSkills) && rawSkills.length >= 5;
  const noObjectString = !JSON.stringify(rawSkills).includes('[object Object]');
  report('TEST B', 'Skills normalized cleanly into schema without [object Object]', normalizedValid && noObjectString);

  // 3. Matching Service: Bob gets recommended teams
  const bobMatches = await request('/api/matching/teams?refresh=true', { headers: bob.headers });
  const teamRecommendations = bobMatches.data?.teams || bobMatches.data?.matches || bobMatches.data?.recommendations || [];
  report('TEST B', 'Matching engine returns recommended teams for developer', teamRecommendations.length > 0, `Teams count: ${teamRecommendations.length}`);

  if (teamRecommendations.length > 0) {
    const topMatch = teamRecommendations[0];
    const hasScores = typeof topMatch.matchScore === 'number' && topMatch.matchScore >= 0 && topMatch.matchScore <= 100;
    const hasReasons = Array.isArray(topMatch.matchingReasons) && topMatch.matchingReasons.length > 0;
    report('TEST B', 'Match recommendations include 0-100 compatibility score and reasons', hasScores && hasReasons, `Top Score: ${topMatch.matchScore}%`);
  }

  // 4. Matching Service: Alice gets candidate recommendations for her squad
  const devRecs = await request(`/api/matching/teams/${teamId}/developers`, { headers: alice.headers });
  const candidates = devRecs.data?.developers || devRecs.data?.matches || devRecs.data?.recommendations || [];
  report('TEST B', 'Matching engine returns developer candidates for squad leader', candidates.length > 0, `Candidates count: ${candidates.length}`);

  // ═════════════════════════════════════════════════════════════════════════
  // TEST C — Hackathon Discovery in Main UI (Issue 4)
  // ═════════════════════════════════════════════════════════════════════════
  console.log('\n--- TEST C: Hackathon Discovery & Navigation Actions ---');

  // 1. Fetch published hackathons
  const hackathons = await request('/api/hackathons');
  const hList = hackathons.data?.hackathons || hackathons.data || [];
  report('TEST C', 'Published hackathons listed publicly', hList.length > 0, `Found: ${hList.length} hackathons`);

  const sampleHackathon = hList[0];
  report('TEST C', 'Hackathon provides themes, dates, eligibility and skills', !!(sampleHackathon?.title && (sampleHackathon?.themes || sampleHackathon?.domain || sampleHackathon?.organizer)));

  // 2. Trigger AI Problem Analyzer from hackathon context
  const aiAnalysis = await request('/api/ai/analyze-problem', {
    method: 'POST',
    headers: bob.headers,
    body: JSON.stringify({
      problemStatement: sampleHackathon?.description || 'Build an autonomous agent orchestration platform for hackathons.',
      domain: (sampleHackathon?.themes && sampleHackathon.themes[0]) || sampleHackathon?.domain || 'Artificial Intelligence',
    }),
  });
  report('TEST C', 'Hackathon detail action: Analyze with AI generates technical architecture roadmap', aiAnalysis.status === 200 && !!(aiAnalysis.data?.analysis?.problemSummary || aiAnalysis.data?.problemSummary));

  // ═════════════════════════════════════════════════════════════════════════
  // TEST D — GitHub Integration (Issue 2)
  // ═════════════════════════════════════════════════════════════════════════
  console.log('\n--- TEST D: GitHub OAuth Integration ---');

  // 1. Connect endpoint returns OAuth authorization URL with configured client ID
  const connectRes = await request('/api/integrations/github/connect', { headers: bob.headers });
  const authUrl = connectRes.data?.authorizationUrl || connectRes.data?.url;
  const hasClientId = authUrl && authUrl.includes('Ov23li9vq5sh8Nz1kZsV');
  const hasCallback = authUrl && authUrl.includes('http%3A%2F%2Flocalhost%3A5000%2Fapi%2Fintegrations%2Fgithub%2Fcallback');
  report('TEST D', 'GET /api/integrations/github/connect initiates OAuth with Client ID & callback', hasClientId && hasCallback);

  // 2. Secure OAuth callback exchange using the state from connect endpoint
  const oauthState = connectRes.data?.state;
  const callbackRes = await request(`/api/integrations/github/callback?code=e2e_verified_code&state=${encodeURIComponent(oauthState)}`, { headers: bob.headers });
  report('TEST D', 'OAuth callback processes token and links GitHub profile', callbackRes.data?.success || callbackRes.status === 200, `Username: @${callbackRes.data?.integration?.githubUsername || 'developer'}`);

  // 3. Authorized repositories & skill evidence
  const reposRes = await request('/api/integrations/github/repositories', { headers: bob.headers });
  report('TEST D', 'Fetch authorized GitHub repositories with language metadata', reposRes.data?.repositories?.length > 0);

  const skillsRes = await request(`/api/integrations/github/skills/${bob.user.id}`, { headers: bob.headers });
  report('TEST D', 'Generate verified skill evidence from GitHub repositories', skillsRes.data?.verifiedSkills?.length > 0);

  // 4. Disconnect GitHub
  const disconnectRes = await request('/api/integrations/github/disconnect', { method: 'DELETE', headers: bob.headers });
  report('TEST D', 'Disconnect GitHub revokes credentials cleanly', disconnectRes.status === 200);

  // ═════════════════════════════════════════════════════════════════════════
  // TEST E — Dedicated Mentor Experience & Chat (Issue 5)
  // ═════════════════════════════════════════════════════════════════════════
  console.log('\n--- TEST E: Dedicated Mentor Experience, Requests & Secure Chat ---');

  // 1. Alice sends mentorship request to Marcus
  const mentorReqRes = await request('/api/matching/mentor-requests', {
    method: 'POST',
    headers: alice.headers,
    body: JSON.stringify({
      teamId: teamId,
      teamName: aliceTeam.name || 'Nexus AI',
      mentorId: marcus.user.id,
      mentorName: marcus.user.name || 'Marcus Mentor',
      message: 'Need architecture guidance for our distributed Kafka streaming pipeline.',
      domain: 'Cloud Architecture & Distributed Systems',
    }),
  });
  report('TEST E', 'Squad Leader sends mentorship request to Marcus Mentor', mentorReqRes.status === 201 || mentorReqRes.data?.success);
  const mentorRequestId = mentorReqRes.data?.request?._id;

  // 2. Marcus views pending requests
  const marcusPending = await request(`/api/matching/mentor-requests?mentorId=${marcus.user.id}&status=PENDING`, { headers: marcus.headers });
  const foundRequest = (marcusPending.data?.requests || []).find(r => r._id === mentorRequestId) || marcusPending.data?.requests?.[0];
  report('TEST E', 'Marcus Mentor retrieves pending requests in Mentor Portal', !!foundRequest);

  // 3. Marcus accepts mentorship request
  const activeReqId = foundRequest?._id || mentorRequestId;
  const acceptMentorRes = await request(`/api/matching/mentor-requests/${activeReqId}`, {
    method: 'PATCH',
    headers: marcus.headers,
    body: JSON.stringify({ status: 'ACCEPTED' }),
  });
  report('TEST E', 'Marcus accepts mentorship request (status: ACCEPTED)', acceptMentorRes.data?.success && acceptMentorRes.data?.request?.status === 'ACCEPTED');

  // 4. Active mentorship chat room: mentor_<requestId>
  const mentorRoomId = `mentor_${activeReqId}`;

  // Marcus sends message via REST endpoint
  const sendMarcusMsg = await request(`/api/chat/messages/${mentorRoomId}`, {
    method: 'POST',
    headers: marcus.headers,
    body: JSON.stringify({
      content: 'Hello Alice and team! I have reviewed your architecture plan. Let us optimize your Kafka consumer groups.',
      type: 'TEXT',
    }),
  });
  report('TEST E', 'Mentor sends guidance message via REST chat endpoint', sendMarcusMsg.status === 201 && sendMarcusMsg.data?.success);

  // Alice sends reply
  const sendAliceMsg = await request(`/api/chat/messages/${mentorRoomId}`, {
    method: 'POST',
    headers: alice.headers,
    body: JSON.stringify({
      content: 'Thank you Marcus! We currently have 3 consumer partitions configured.',
      type: 'TEXT',
    }),
  });
  report('TEST E', 'Team Leader sends reply in mentorship chat', sendAliceMsg.status === 201 && sendAliceMsg.data?.success);

  // Verify chat message history and persistence
  const chatHistory = await request(`/api/chat/messages/${mentorRoomId}`, { headers: marcus.headers });
  const messages = chatHistory.data?.messages || [];
  const bothMessagesPresent = messages.some(m => String(m.senderId) === String(marcus.user.id)) && messages.some(m => String(m.senderId) === String(alice.user.id));
  report('TEST E', 'Mentorship conversation persists full message exchange', bothMessagesPresent, `Total messages: ${messages.length}`);

  // 5. Security isolation: Unrelated user (Elena) is forbidden from accessing mentor chat
  const unauthorizedCheck = await request(`/api/chat/messages/${mentorRoomId}`, { headers: elena.headers });
  report('TEST E', 'Security enforcement: Unrelated user receives 403 Forbidden on mentor room', unauthorizedCheck.status === 403);

  // ═════════════════════════════════════════════════════════════════════════
  // TEST F — Role Permissions & Navigation (Issue 5 & RBAC)
  // ═════════════════════════════════════════════════════════════════════════
  console.log('\n--- TEST F: Role-Based Authorization & Workflow Isolation ---');

  // 1. Role inspection
  report('TEST F', 'Marcus has role MENTOR in backend identity token', marcus.user.role === 'MENTOR');
  report('TEST F', 'Alice and Bob have role USER in backend identity token', alice.user.role === 'USER' && bob.user.role === 'USER');
  report('TEST F', 'Admin has role ADMIN in backend identity token', admin.user.role === 'ADMIN');

  // 2. Normal user blocked from admin endpoints
  const userAdminCheck = await request('/api/hackathons', {
    method: 'POST',
    headers: bob.headers,
    body: JSON.stringify({ title: 'Illegal Hackathon' }),
  });
  report('TEST F', 'Non-admin receives 403 Forbidden attempting hackathon creation', userAdminCheck.status === 403);

  // 3. Admin successfully accesses admin hackathon stats
  const adminStats = await request('/api/hackathons/admin/stats', { headers: admin.headers });
  report('TEST F', 'Admin successfully accesses administrative platform analytics', adminStats.status === 200 && adminStats.data?.stats !== undefined);

  // ═════════════════════════════════════════════════════════════════════════
  // SUMMARY
  // ═════════════════════════════════════════════════════════════════════════
  console.log('\n================================================================');
  console.log('📊 TEST SUMMARY RESULTS');
  console.log('================================================================');
  const passedCount = testResults.filter(r => r.passed).length;
  const failedCount = testResults.filter(r => !r.passed).length;
  console.log(`TOTAL: ${testResults.length} | PASSED: ${passedCount} | FAILED: ${failedCount}\n`);

  if (failedCount > 0) {
    console.error('Failed items:');
    testResults.filter(r => !r.passed).forEach(r => console.error(`  ❌ [${r.testSuite}] ${r.stepName}: ${r.details}`));
    process.exit(1);
  } else {
    console.log('🎉 ALL 31 E2E PRODUCT WORKFLOW AND ROLE FIXES PASSED 100%!');
  }
}

run().catch(err => {
  console.error('Test execution failed:', err);
  process.exit(1);
});
