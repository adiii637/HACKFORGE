const GATEWAY = 'http://127.0.0.1:5000';

async function req(path, options = {}) {
  const res = await fetch(GATEWAY + path, {
    method: options.method || 'GET',
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    body: options.body ? JSON.stringify(options.body) : undefined,
  });
  let data = null;
  try { data = await res.json(); } catch {}
  return { status: res.status, ok: res.ok, data };
}

async function login(email, password) {
  const r = await req('/api/auth/login', { method: 'POST', body: { email, password } });
  if (!r.ok || !r.data?.accessToken) throw new Error('Login failed: ' + email);
  return { token: r.data.accessToken, user: r.data.user };
}

function assert(cond, msg) {
  if (!cond) { console.error('❌ ' + msg); throw new Error(msg); }
  console.log('  ✅ ' + msg);
}

async function runInvitationAndJoinWorkflow() {
  console.log('\n======================================================');
  console.log('🔄 VERIFYING INVITATION & JOIN-REQUEST WORKFLOWS');
  console.log('======================================================\n');

  const leader = await login('aditya.raj@hackforge.test', 'TestLead123!');
  const dev = await login('aryan.raj@hackforge.test', 'TestDevBackend123!');

  // 1. Team Leader creates a fresh dedicated team for this test
  console.log('1. Leader creates test team...');
  const createTeamRes = await req('/api/teams', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + leader.token },
    body: {
      name: 'E2E Formation Team ' + Date.now().toString().slice(-4),
      hackathonId: '6b074b947e1c9a4acbc9df18',
      description: 'Verifying invitation and join request lifecycles',
      requiredSkills: ['Node.js', 'React'],
      maximumMembers: 4,
    }
  });
  assert(createTeamRes.ok, 'Test team created successfully');
  const teamId = createTeamRes.data.team._id || createTeamRes.data.team.id;
  console.log('  Team ID:', teamId, 'Initial vacancies:', createTeamRes.data.team.vacancies);

  // 2. Leader sends Invitation to Developer (Aryan Raj)
  console.log('\n2. Leader invites Developer (Aryan Raj)...');
  const inviteRes = await req(`/api/teams/${teamId}/invitations`, {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + leader.token },
    body: { userId: dev.user.id || dev.user._id, message: 'Please join our team!' },
  });
  assert(inviteRes.ok, 'Invitation created successfully');
  const invitationId = inviteRes.data.invitation._id || inviteRes.data.invitation.id;

  // 3. Developer receives notification & lists invitations
  console.log('\n3. Developer checks invitations & notifications...');
  await new Promise(r => setTimeout(r, 1000)); // Kafka delivery
  const myInvitesRes = await req('/api/teams/invitations/me', {
    headers: { Authorization: 'Bearer ' + dev.token }
  });
  assert(myInvitesRes.ok, 'Developer can fetch their invitations');
  const foundInvite = myInvitesRes.data.invitations?.find(i => String(i._id) === String(invitationId));
  assert(foundInvite !== undefined, 'Developer sees the pending invitation');

  // Check Developer notifications
  const devNotifsRes = await req('/api/notifications', {
    headers: { Authorization: 'Bearer ' + dev.token }
  });
  assert(devNotifsRes.ok, 'Developer notifications fetched');
  const hasInviteNotif = devNotifsRes.data.notifications?.some(n => n.type === 'TEAM_INVITATION_CREATED');
  assert(hasInviteNotif, 'Developer received Kafka notification for invitation');

  // 4. Developer accepts invitation
  console.log('\n4. Developer accepts invitation...');
  const acceptRes = await req(`/api/teams/invitations/${invitationId}`, {
    method: 'PATCH',
    headers: { Authorization: 'Bearer ' + dev.token },
    body: { action: 'ACCEPT' },
  });
  assert(acceptRes.ok, 'Invitation accepted successfully (action: ACCEPT)');

  // Duplicate accept must be rejected
  const dupAcceptRes = await req(`/api/teams/invitations/${invitationId}`, {
    method: 'PATCH',
    headers: { Authorization: 'Bearer ' + dev.token },
    body: { action: 'ACCEPT' },
  });
  assert(dupAcceptRes.status === 400, 'Duplicate acceptance rejected (HTTP 400)');

  // 5. Verify Team Roster and Vacancies
  console.log('\n5. Verifying team membership & vacancies...');
  const teamCheckRes = await req(`/api/teams/${teamId}`, {
    headers: { Authorization: 'Bearer ' + leader.token }
  });
  assert(teamCheckRes.ok, 'Team details fetched');
  const members = teamCheckRes.data.team.members || [];
  const devIsMember = members.some(m => String(m.userId) === String(dev.user.id || dev.user._id));
  assert(devIsMember, 'Aryan Raj is listed in team members roster');
  assert(teamCheckRes.data.team.vacancies === 2, 'Vacancies decremented accurately to 2');

  // 6. Developer accesses workspace chat
  console.log('\n6. Developer accesses workspace & sends message...');
  const devChatRes = await req(`/api/chat/messages/${teamId}`, {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + dev.token },
    body: { content: 'Joined team via invitation! Ready to build backend.' },
  });
  assert(devChatRes.ok, 'Developer has authorized access to team chat');
  assert(devChatRes.data.message.senderName === 'Aryan Raj', 'Chat message records real sender name "Aryan Raj"');

  // 7. Join Request Workflow: Developer Mayank sends join request
  console.log('\n7. Testing Join-Request workflow (Mayank Tripathi)...');
  const mayank = await login('mayank.tripathi@hackforge.test', 'TestDev123!');
  const joinReqRes = await req(`/api/teams/${teamId}/join-requests`, {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + mayank.token },
    body: { message: 'I can help with frontend & UI components!' },
  });
  assert(joinReqRes.ok, 'Join request submitted successfully');
  const joinRequestId = joinReqRes.data.joinRequest?._id || joinReqRes.data.joinRequest?.id;

  // Duplicate join request must be rejected
  const dupJoinRes = await req(`/api/teams/${teamId}/join-requests`, {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + mayank.token },
    body: { message: 'Duplicate request' },
  });
  assert(dupJoinRes.status === 409 || dupJoinRes.status === 400, 'Duplicate pending join request rejected');

  // Leader views join requests
  const listJoinRes = await req(`/api/teams/${teamId}/join-requests`, {
    headers: { Authorization: 'Bearer ' + leader.token }
  });
  assert(listJoinRes.ok, 'Leader lists team join requests');
  const foundJoin = listJoinRes.data.joinRequests?.find(r => String(r._id) === String(joinRequestId));
  assert(foundJoin !== undefined, 'Leader sees Mayank\'s join request');

  // Leader accepts join request
  const acceptJoinRes = await req(`/api/teams/${teamId}/join-requests/${joinRequestId}`, {
    method: 'PATCH',
    headers: { Authorization: 'Bearer ' + leader.token },
    body: { status: 'ACCEPTED' },
  });
  assert(acceptJoinRes.ok, 'Leader accepts join request');

  // Verify Mayank is now member
  const finalTeamRes = await req(`/api/teams/${teamId}`, {
    headers: { Authorization: 'Bearer ' + leader.token }
  });
  const finalMembers = finalTeamRes.data.team.members || [];
  const mayankIsMember = finalMembers.some(m => String(m.userId) === String(mayank.user.id || mayank.user._id));
  assert(mayankIsMember, 'Mayank Tripathi is listed in team members roster');
  assert(finalTeamRes.data.team.vacancies === 1, 'Vacancies decremented to 1');

  console.log('\n======================================================');
  console.log('🎉 INVITATION & JOIN-REQUEST WORKFLOWS VERIFIED 100%!');
  console.log('======================================================\n');
}

runInvitationAndJoinWorkflow().catch(e => { console.error(e); process.exit(1); });
