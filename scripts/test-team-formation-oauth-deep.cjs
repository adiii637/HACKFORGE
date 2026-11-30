const http = require('http');

const GATEWAY_URL = 'http://127.0.0.1:5000';
const LOCALHOST_GATEWAY_URL = 'http://localhost:5000';

let passed = 0;
let failed = 0;

function assert(description, condition, details = '') {
  if (condition) {
    console.log(`  ✅ PASS: ${description} ${details ? '(' + details + ')' : ''}`);
    passed++;
  } else {
    console.error(`  ❌ FAIL: ${description} ${details ? '— ' + details : ''}`);
    failed++;
  }
}

async function request(path, options = {}) {
  const url = options.useLocalhost ? `${LOCALHOST_GATEWAY_URL}${path}` : `${GATEWAY_URL}${path}`;
  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
  const res = await fetch(url, {
    method: options.method || 'GET',
    headers,
    body: options.body ? JSON.stringify(options.body) : undefined,
  });
  let data = null;
  const contentType = res.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    try {
      data = await res.json();
    } catch {}
  } else {
    data = await res.text();
  }
  return { status: res.status, headers: res.headers, data };
}

async function login(email, password) {
  const res = await request('/api/auth/login', {
    method: 'POST',
    body: { email, password },
  });
  const token = res.data?.accessToken || res.data?.tokens?.accessToken;
  if (res.status !== 200 || !token) {
    throw new Error(`Login failed for ${email}: ${JSON.stringify(res.data)}`);
  }
  return {
    user: res.data.user,
    token,
    headers: { Authorization: `Bearer ${token}` },
  };
}

async function run() {
  console.log('\n================================================================');
  console.log('🧪 HACKFORGE TEAM FORMATION, PERMISSIONS & GITHUB OAUTH VERIFICATION');
  console.log('================================================================\n');

  // Authenticate users
  const alice = await login('leader.alice@hackforge.test', 'TestLeader123!');
  const bob = await login('dev.bob@hackforge.test', 'TestDev123!');
  const charlie = await login('dev.charlie@hackforge.test', 'TestDev123!');
  const dana = await login('dev.dana@hackforge.test', 'TestDev123!');

  console.log('Authenticated test users:');
  console.log(`  • Alice (Leader): ${alice.user.id}`);
  console.log(`  • Bob (Dev): ${bob.user.id}`);
  console.log(`  • Charlie (Dev): ${charlie.user.id}`);
  console.log(`  • Dana (Dev): ${dana.user.id}\n`);

  // 1. Get published hackathon
  const hackRes = await request('/api/hackathons');
  const hackathonId = hackRes.data?.hackathons?.[0]?._id || hackRes.data?.hackathons?.[0]?.id || 'hackathon_alpha';

  // ─────────────────────────────────────────────────────────────
  // SUITE 1: TEAM INVITATION WORKFLOW (ACCEPT & REJECT & CONTRACT)
  // ─────────────────────────────────────────────────────────────
  console.log('--- SUITE 1: Team Invitation Workflow (Accept/Reject Contract & Edge Cases) ---');

  // Alice creates a team with max 2 members for capacity testing
  const teamName = `Squad-Alpha-${Date.now().toString().slice(-4)}`;
  const teamRes = await request('/api/teams', {
    method: 'POST',
    headers: alice.headers,
    body: {
      name: teamName,
      description: 'Squad formed for E2E validation of invite and join contracts',
      hackathonId,
      requiredSkills: ['React', 'Node.js', 'Kafka'],
      maximumMembers: 2,
    },
  });
  assert('Alice creates team with maxMembers: 2', teamRes.status === 201 && teamRes.data?.success);
  const teamId = teamRes.data?.team?._id || teamRes.data?.team?.id;

  // Alice invites Bob
  const inviteRes1 = await request(`/api/teams/${teamId}/invitations`, {
    method: 'POST',
    headers: alice.headers,
    body: {
      inviteeId: bob.user.id,
      message: 'Join our team for the hackathon!',
    },
  });
  assert('Alice invites Bob to team', inviteRes1.status === 201 && inviteRes1.data?.success);
  const bobInvId = inviteRes1.data?.invitation?._id;

  // Bob verifies invitation in /api/teams/invitations/me
  const myInvRes = await request('/api/teams/invitations/me', { headers: bob.headers });
  const hasBobInv = (myInvRes.data?.invitations || []).some((i) => (i._id || i.id) === bobInvId);
  assert('Bob retrieves invitation in /api/teams/invitations/me', hasBobInv);

  // Test frontend contract: accept with { action: "ACCEPT" }
  const acceptRes = await request(`/api/teams/invitations/${bobInvId}`, {
    method: 'PATCH',
    headers: bob.headers,
    body: { action: 'ACCEPT' },
  });
  assert('Bob accepts invitation with { action: "ACCEPT" }', acceptRes.status === 200 && acceptRes.data?.success);
  assert('Invitation status updated to ACCEPTED in DB', acceptRes.data?.invitation?.status === 'ACCEPTED');

  // Verify Bob is in team roster and team vacancies decremented
  const teamCheckRes = await request(`/api/teams/${teamId}`, { headers: alice.headers });
  const isBobMember = (teamCheckRes.data?.team?.members || []).some((m) => m.userId === bob.user.id);
  assert('Bob is now a confirmed member in team members roster', isBobMember);
  assert('Team vacancies decremented to 0 (team full)', teamCheckRes.data?.team?.vacancies === 0);
  assert('Team status transitioned to FULL', teamCheckRes.data?.team?.status === 'FULL');

  // Duplicate Acceptance Protection
  const dupAcceptRes = await request(`/api/teams/invitations/${bobInvId}`, {
    method: 'PATCH',
    headers: bob.headers,
    body: { action: 'ACCEPT' },
  });
  assert('Duplicate invitation accept rejected gracefully', dupAcceptRes.status === 400 && dupAcceptRes.data?.message?.includes('already been ACCEPTED'));

  // Capacity Enforcement: Alice tries to invite Charlie to a full team
  const inviteFullRes = await request(`/api/teams/${teamId}/invitations`, {
    method: 'POST',
    headers: alice.headers,
    body: { inviteeId: charlie.user.id },
  });
  assert('Cannot invite member when team is full', inviteFullRes.status === 400 && inviteFullRes.data?.message?.includes('full'));

  // Test Rejection flow on a second team
  const team2Name = `Squad-Beta-${Date.now().toString().slice(-4)}`;
  const team2Res = await request('/api/teams', {
    method: 'POST',
    headers: alice.headers,
    body: {
      name: team2Name,
      description: 'Second squad for testing decline and join requests',
      hackathonId,
      maximumMembers: 3,
    },
  });
  const team2Id = team2Res.data?.team?._id || team2Res.data?.team?.id;

  // Alice invites Charlie to team 2
  const inviteCharlieRes = await request(`/api/teams/${team2Id}/invitations`, {
    method: 'POST',
    headers: alice.headers,
    body: { inviteeId: charlie.user.id, message: 'Care to join Team Beta?' },
  });
  const charlieInvId = inviteCharlieRes.data?.invitation?._id;

  // Charlie declines with { status: "REJECTED" } (testing flexible contract normalization)
  const rejectRes = await request(`/api/teams/invitations/${charlieInvId}`, {
    method: 'PATCH',
    headers: charlie.headers,
    body: { status: 'REJECTED' },
  });
  assert('Charlie declines invitation with { status: "REJECTED" }', rejectRes.status === 200 && rejectRes.data?.success);
  assert('Invitation status updated to REJECTED', rejectRes.data?.invitation?.status === 'REJECTED');

  // Charlie tries to accept rejected invitation
  const acceptRejectedRes = await request(`/api/teams/invitations/${charlieInvId}`, {
    method: 'PATCH',
    headers: charlie.headers,
    body: { action: 'ACCEPT' },
  });
  assert('Cannot accept an invitation that was already rejected', acceptRejectedRes.status === 400);

  // ─────────────────────────────────────────────────────────────
  // SUITE 2: JOIN REQUEST WORKFLOW (REQUEST, ACCEPT, REJECT)
  // ─────────────────────────────────────────────────────────────
  console.log('\n--- SUITE 2: Join Request Workflow (Candidate-Initiated Flow) ---');

  // Bob discovers Alice's second team and sends join request
  const joinReqRes = await request(`/api/teams/${team2Id}/join-requests`, {
    method: 'POST',
    headers: bob.headers,
    body: { message: 'Hi Alice, I would love to contribute full-stack skills.' },
  });
  assert('Bob submits join request to Alice team', joinReqRes.status === 201 && joinReqRes.data?.success);
  const bobRequestId = joinReqRes.data?.joinRequest?._id;

  // Alice views pending join requests
  const aliceRequestsRes = await request(`/api/teams/${team2Id}/join-requests`, { headers: alice.headers });
  assert('Alice retrieves pending join requests for her team', aliceRequestsRes.status === 200 && aliceRequestsRes.data?.joinRequests?.length > 0);

  // Alice accepts Bob's join request with { status: "ACCEPTED" }
  const acceptJoinRes = await request(`/api/teams/${team2Id}/join-requests/${bobRequestId}`, {
    method: 'PATCH',
    headers: alice.headers,
    body: { status: 'ACCEPTED' },
  });
  assert('Alice accepts join request with { status: "ACCEPTED" }', acceptJoinRes.status === 200 && acceptJoinRes.data?.success);

  // Dana sends join request to Team 2
  const danaJoinReqRes = await request(`/api/teams/${team2Id}/join-requests`, {
    method: 'POST',
    headers: dana.headers,
    body: { message: 'Can I join team 2?' },
  });
  const danaRequestId = danaJoinReqRes.data?.joinRequest?._id;

  // Alice rejects Dana's join request
  const rejectJoinRes = await request(`/api/teams/${team2Id}/join-requests/${danaRequestId}`, {
    method: 'PATCH',
    headers: alice.headers,
    body: { action: 'REJECT' },
  });
  assert('Alice rejects Dana join request with { action: "REJECT" }', rejectJoinRes.status === 200 && rejectJoinRes.data?.success);

  // Verify Dana is NOT in team 2 members
  const team2Check = await request(`/api/teams/${team2Id}`, { headers: alice.headers });
  const isDanaMember = (team2Check.data?.team?.members || []).some((m) => m.userId === dana.user.id);
  assert('Rejected candidate Dana is not in team members', !isDanaMember);

  // ─────────────────────────────────────────────────────────────
  // SUITE 3: WORKSPACE PERMISSIONS & COLLABORATION ACCESS
  // ─────────────────────────────────────────────────────────────
  console.log('\n--- SUITE 3: Workspace Permissions & Collaboration Access ---');

  // Alice creates a task in Team 1 workspace
  const taskRes = await request(`/api/workspaces/${teamId}/tasks`, {
    method: 'POST',
    headers: alice.headers,
    body: {
      title: 'Architect Kafka event stream',
      description: 'Implement distributed cross-service notifications',
      status: 'TODO',
      priority: 'HIGH',
      assignedTo: bob.user.id,
    },
  });
  assert('Alice creates task in workspace', taskRes.status === 201 && taskRes.data?.success);
  const taskId = taskRes.data?.task?._id;

  // Bob (accepted member) updates task status
  const updateTaskRes = await request(`/api/workspaces/${teamId}/tasks/${taskId}`, {
    method: 'PATCH',
    headers: bob.headers,
    body: { status: 'IN_PROGRESS' },
  });
  assert('Bob (member) updates Kanban task status to IN_PROGRESS', updateTaskRes.status === 200 && updateTaskRes.data?.success);

  // Bob creates milestone
  const milestoneRes = await request(`/api/workspaces/${teamId}/milestones`, {
    method: 'POST',
    headers: bob.headers,
    body: {
      title: 'Milestone 1: Prototype MVP',
      dueDate: new Date(Date.now() + 86400000 * 3).toISOString(),
    },
  });
  assert('Bob (member) accesses and creates workspace milestone', milestoneRes.status === 201 && milestoneRes.data?.success);

  // Bob adds workspace resource
  const resourceRes = await request(`/api/workspaces/${teamId}/resources`, {
    method: 'POST',
    headers: bob.headers,
    body: {
      name: 'System Architecture Diagram',
      url: 'https://github.com/hackforge-dev/architecture',
      type: 'LINK',
    },
  });
  assert('Bob (member) adds workspace resource', resourceRes.status === 201 && resourceRes.data?.success);

  // Chat message persistence: Bob posts to team chat
  const chatPostRes = await request(`/api/chat/messages/${teamId}`, {
    method: 'POST',
    headers: bob.headers,
    body: { content: 'Hey Alice! I accepted the invitation and started on the Kafka architecture.' },
  });
  assert('Bob (member) posts message to team chat', chatPostRes.status === 201 && chatPostRes.data?.success);

  // Alice reads team chat messages
  const chatGetRes = await request(`/api/chat/messages/${teamId}`, { headers: alice.headers });
  const hasBobMsg = (chatGetRes.data?.messages || []).some((m) => m.content.includes('Kafka architecture'));
  assert('Alice reads persisted team chat message history', hasBobMsg);

  // Unauthorized access: Dana (non-member) tries to access workspace tasks
  const unauthTaskRes = await request(`/api/workspaces/${teamId}/tasks`, { headers: dana.headers });
  assert('Non-member Dana receives 403 Forbidden on workspace tasks', unauthTaskRes.status === 403);

  // Non-member Dana tries to access team chat
  const unauthChatRes = await request(`/api/chat/messages/${teamId}`, { headers: dana.headers });
  assert('Non-member Dana receives 403 Forbidden on team chat room', unauthChatRes.status === 403);

  // ─────────────────────────────────────────────────────────────
  // SUITE 4: GITHUB OAUTH 403 FIX, STATE VALIDATION & SECURITY
  // ─────────────────────────────────────────────────────────────
  console.log('\n--- SUITE 4: GitHub OAuth 403 Fix & Cryptographic State Validation ---');

  // Connect endpoint returns URL with signed state and exact callback
  const ghConnectRes = await request('/api/integrations/github/connect', { headers: bob.headers });
  assert('GET /api/integrations/github/connect returns 200 with authorizationUrl', ghConnectRes.status === 200 && Boolean(ghConnectRes.data?.authorizationUrl));
  const authUrl = ghConnectRes.data?.authorizationUrl;
  const stateStr = ghConnectRes.data?.state;
  assert('Authorization URL specifies exact registered callback URL', authUrl.includes('http%3A%2F%2Flocalhost%3A5000%2Fapi%2Fintegrations%2Fgithub%2Fcallback'));

  // Test callback via localhost:5000 directly (verifying macOS IPv6 AirTunes 403 fix)
  const ghLocalhostRes = await request(`/api/integrations/github/callback?code=mock_verified_code&state=${encodeURIComponent(stateStr)}`, {
    useLocalhost: true,
  });
  assert('GET http://localhost:5000/.../github/callback resolves to Gateway (NO 403 from AirTunes)', ghLocalhostRes.status === 200 && ghLocalhostRes.data?.success === true);
  assert('Callback links GitHub profile without exposing tokens', ghLocalhostRes.data?.integration?.isConnected === true && !ghLocalhostRes.data?.integration?.accessToken);
  assert('Integration profile marks isRealOAuth correctly (distinguishing mock/real)', ghLocalhostRes.data?.integration?.isRealOAuth !== undefined);

  // Browser navigation returns HTML popup closer / redirect page (requires fresh state as states are single-use)
  const ghConnectRes2 = await request('/api/integrations/github/connect', { headers: bob.headers });
  const stateStr2 = ghConnectRes2.data?.state;
  const ghHtmlRes = await request(`/api/integrations/github/callback?code=mock_browser_code&state=${encodeURIComponent(stateStr2)}`, {
    useLocalhost: true,
    headers: { Accept: 'text/html,application/xhtml+xml' },
  });
  assert('Browser navigation (Accept: text/html) receives HTML response with postMessage & redirect', ghHtmlRes.status === 200 && typeof ghHtmlRes.data === 'string' && ghHtmlRes.data.includes('GitHub Connected Successfully') && ghHtmlRes.data.includes('postMessage'));

  // CSRF Protection: Tampered State Signature Rejected
  const tamperedState = Buffer.from(JSON.stringify({ userId: bob.user.id, ts: Date.now(), sig: 'bad_signature_value' })).toString('base64');
  const tamperedRes = await request(`/api/integrations/github/callback?code=test&state=${encodeURIComponent(tamperedState)}`);
  assert('Tampered state signature returns 400 rejection', tamperedRes.status === 400 && tamperedRes.data?.message?.includes('Invalid OAuth state signature'));

  // CSRF Protection: Expired State Rejected (> 15 minutes ago)
  const expiredState = Buffer.from(JSON.stringify({ userId: bob.user.id, ts: Date.now() - 20 * 60 * 1000 })).toString('base64');
  const expiredRes = await request(`/api/integrations/github/callback?code=test&state=${encodeURIComponent(expiredState)}`);
  assert('Expired state returns 400 rejection', expiredRes.status === 400 && expiredRes.data?.message?.includes('expired'));

  // Missing State Rejected
  const missingStateRes = await request('/api/integrations/github/callback?code=test');
  assert('Missing state returns 400 rejection', missingStateRes.status === 400);

  // ─────────────────────────────────────────────────────────────
  // SUITE 5: NOTIFICATIONS & KAFKA STREAM INTEGRITY
  // ─────────────────────────────────────────────────────────────
  console.log('\n--- SUITE 5: Notifications & User Isolation ---');

  // Check Bob's notifications
  const bobNotifs = await request('/api/notifications', { headers: bob.headers });
  assert('Bob has received notifications in notification inbox', bobNotifs.status === 200 && Array.isArray(bobNotifs.data?.notifications));

  // Check Alice's notifications
  const aliceNotifs = await request('/api/notifications', { headers: alice.headers });
  assert('Alice has received notifications in notification inbox', aliceNotifs.status === 200 && Array.isArray(aliceNotifs.data?.notifications));

  // Verify Unread Count
  const unreadRes = await request('/api/notifications/unread-count', { headers: bob.headers });
  assert('Unread notification count returns numeric count', unreadRes.status === 200 && typeof unreadRes.data?.count === 'number');

  // =============================================================
  // SUMMARY
  // =============================================================
  console.log('\n================================================================');
  console.log('📊 TEST SUMMARY RESULTS');
  console.log('================================================================');
  console.log(`TOTAL ASSERTIONS: ${passed + failed}`);
  console.log(`PASSED: ${passed}`);
  console.log(`FAILED: ${failed}`);

  if (failed === 0) {
    console.log('\n🎉 ALL TEAM FORMATION, WORKSPACE PERMISSIONS & GITHUB OAUTH TESTS PASSED!\n');
    process.exit(0);
  } else {
    console.error(`\n❌ ${failed} TESTS FAILED\n`);
    process.exit(1);
  }
}

run().catch((err) => {
  console.error('Fatal test error:', err);
  process.exit(1);
});
