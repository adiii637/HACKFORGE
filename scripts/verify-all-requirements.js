import http from 'http';

const GATEWAY_URL = 'http://127.0.0.1:5000';

async function request(path, options = {}) {
  const url = new URL(path, GATEWAY_URL);
  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
  const method = options.method || 'GET';
  const body = options.body ? JSON.stringify(options.body) : undefined;

  const res = await fetch(url.toString(), {
    method,
    headers,
    body,
  });

  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }

  return { status: res.status, ok: res.ok, data };
}

async function login(email, password) {
  const res = await request('/api/auth/login', {
    method: 'POST',
    body: { email, password },
  });
  if (!res.ok || !res.data?.accessToken) {
    throw new Error(`Login failed for ${email}: ${res.data?.message || res.status}`);
  }
  return { token: res.data.accessToken, user: res.data.user };
}

function assert(condition, message) {
  if (!condition) {
    console.error(`❌ ASSERTION FAILED: ${message}`);
    throw new Error(message);
  }
  console.log(`  ✅ ${message}`);
}

async function runVerification() {
  console.log('\n======================================================');
  console.log('🚀 HACKFORGE COMPREHENSIVE REQUIREMENTS VERIFICATION');
  console.log('======================================================\n');

  // 1. Log in users
  console.log('1. Authenticating test users...');
  const leader = await login('aditya.raj@hackforge.test', 'TestLead123!');
  assert(leader.user.name === 'Aditya Raj', 'Leader is Aditya Raj');

  const dev = await login('mayank.tripathi@hackforge.test', 'TestDev123!');
  assert(dev.user.name === 'Mayank Tripathi', 'Developer is Mayank Tripathi');

  const mentor = await login('ghanshyam.sir@hackforge.test', 'TestMentor123!');
  assert(mentor.user.name === 'Ghanshyam Sir', 'Mentor is Ghanshyam Sir');
  assert(mentor.user.role === 'MENTOR', 'Ghanshyam Sir has MENTOR role');

  const dev2 = await login('aryan.raj@hackforge.test', 'TestDevBackend123!');
  assert(dev2.user.name === 'Aryan Raj', 'Backend dev is Aryan Raj');

  // 2. GitHub OAuth connect endpoint
  console.log('\n2. Testing GitHub OAuth Flow...');
  const ghRes = await request('/api/integrations/github/connect', {
    headers: { Authorization: `Bearer ${leader.token}` },
  });
  assert(ghRes.ok, 'GitHub connect endpoint returned 200');
  assert(ghRes.data?.success === true, 'GitHub connect success is true');
  assert(ghRes.data?.url?.includes('client_id=Ov23li9vq5sh8Nz1kZsV'), 'GitHub OAuth URL contains client_id');
  assert(ghRes.data?.url?.includes('redirect_uri='), 'GitHub OAuth URL contains redirect_uri');
  assert(ghRes.data?.state, 'OAuth state token generated');

  // 3. Mentor Discovery
  console.log('\n3. Testing Mentor Discovery...');
  const mentorListRes = await request('/api/matching/mentors', {
    headers: { Authorization: `Bearer ${leader.token}` },
  });
  assert(mentorListRes.ok, 'GET /api/matching/mentors returned 200');
  const mentors = mentorListRes.data?.mentors || [];
  const foundGhanshyam = mentors.find(
    (m) => (m.mentor?.name || m.name) === 'Ghanshyam Sir'
  );
  assert(foundGhanshyam !== undefined, 'Ghanshyam Sir appears in Mentor Network');
  const ghProfile = foundGhanshyam.mentor || foundGhanshyam;
  assert(Array.isArray(ghProfile.skills) && ghProfile.skills.length > 0, 'Ghanshyam Sir has skills listed');
  assert(ghProfile.skills.every((s) => typeof s === 'string' || typeof s?.name === 'string'), 'Skills are clean strings/objects');

  // 4. Strict Role Separation
  console.log('\n4. Testing Strict Role Separation...');
  // Developer discovery list must NOT contain mentors
  const devListRes = await request('/api/users?role=USER&limit=50', {
    headers: { Authorization: `Bearer ${leader.token}` },
  });
  assert(devListRes.ok, 'GET /api/users?role=USER returned 200');
  const devList = devListRes.data?.developers || [];
  const mentorInDevList = devList.find((u) => u.role === 'MENTOR');
  assert(mentorInDevList === undefined, 'Zero mentors appear in developer discovery list');

  // Mentor cannot request to join a team
  const mentorJoinRes = await request('/api/teams/6b0bb2c210d22c9436b9d165/join-requests', {
    method: 'POST',
    headers: { Authorization: `Bearer ${mentor.token}` },
    body: { message: 'Can I join as member?' },
  });
  assert(mentorJoinRes.status === 400 || mentorJoinRes.status === 403, 'Mentor cannot join project team (blocked with 400/403)');

  // Leader cannot invite a mentor as project team member
  const inviteMentorRes = await request('/api/teams/6b0bb2c210d22c9436b9d165/invitations', {
    method: 'POST',
    headers: { Authorization: `Bearer ${leader.token}` },
    body: { userId: mentor.user.id || mentor.user._id, message: 'Join as member' },
  });
  assert(inviteMentorRes.status === 400, 'Leader cannot invite mentor as member (blocked with 400)');

  // 5. Mentorship Request & Response Workflow
  console.log('\n5. Testing Mentorship Request & Response Workflow...');
  const reqRes = await request('/api/matching/mentor-requests', {
    headers: { Authorization: `Bearer ${mentor.token}` },
  });
  assert(reqRes.ok, 'GET /api/matching/mentor-requests returned 200');
  const requests = reqRes.data?.requests || [];
  assert(requests.length > 0, 'Mentor has mentorship requests listed');
  const activeReq = requests[0];

  // Unauthorized user cannot accept mentor request
  const unauthAcceptRes = await request(`/api/matching/mentor-requests/${activeReq._id}`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${dev.token}` },
    body: { status: 'ACCEPTED' },
  });
  assert(unauthAcceptRes.status === 403, 'Unauthorized user cannot accept mentor request (blocked with 403)');

  // 6. Chat Sender Identity & Team Chat
  console.log('\n6. Testing Chat Sender Identity & Access Control...');
  const teamChatRes = await request('/api/chat/messages/6b0bb2c210d22c9436b9d165', {
    headers: { Authorization: `Bearer ${leader.token}` },
  });
  assert(teamChatRes.ok, 'Team chat history accessible to leader');
  const msgs = teamChatRes.data?.messages || [];
  assert(msgs.length > 0, 'Chat messages exist');
  assert(msgs.some((m) => m.senderName === 'Aditya Raj'), 'Messages show real sender name "Aditya Raj"');
  assert(msgs.some((m) => m.senderName === 'Mayank Tripathi'), 'Messages show real sender name "Mayank Tripathi"');
  assert(msgs.every((m) => m.senderName !== 'User'), 'No generic "User" sender names exist in chat history');

  // Non-member cannot access team chat
  const nonMemberChatRes = await request('/api/chat/messages/6b0bb2c210d22c9436b9d165', {
    headers: { Authorization: `Bearer ${dev2.token}` },
  });
  assert(nonMemberChatRes.status === 403, 'Non-member blocked from team chat (403)');

  // Mentor chat room displays real names
  const mentorRoomId = `mentor_${activeReq._id}`;
  const mentorChatRes = await request(`/api/chat/messages/${mentorRoomId}`, {
    headers: { Authorization: `Bearer ${mentor.token}` },
  });
  assert(mentorChatRes.ok, 'Mentor room accessible to mentor');
  const mentorMsgs = mentorChatRes.data?.messages || [];
  assert(mentorMsgs.some((m) => m.senderName === 'Ghanshyam Sir'), 'Mentor room shows "Ghanshyam Sir"');

  // 7. Notifications & Kafka Verification
  console.log('\n7. Testing Notifications & Kafka Delivery...');
  const notifRes = await request('/api/notifications', {
    headers: { Authorization: `Bearer ${leader.token}` },
  });
  assert(notifRes.ok, 'Leader notifications fetched successfully');
  const notifs = notifRes.data?.notifications || [];
  assert(notifs.length > 0, 'Notifications delivered and stored');
  assert(notifs.some((n) => n.title?.includes('Mentorship')), 'Mentorship notification received via Kafka');

  console.log('\n======================================================');
  console.log('🎉 ALL HACKFORGE VERIFICATION CHECKS PASSED PERFECTLY!');
  console.log('======================================================\n');
}

runVerification().catch((err) => {
  console.error('\n❌ Verification failed with error:', err.message);
  process.exit(1);
});
