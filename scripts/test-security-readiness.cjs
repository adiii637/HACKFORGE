const assert = require('assert');

const GATEWAY_URL = 'http://127.0.0.1:5000';

let passed = 0;
let total = 0;

function check(label, condition, details = '') {
  total++;
  if (condition) {
    console.log(`  ✅ PASS: ${label}`);
    passed++;
  } else {
    console.error(`  ❌ FAIL: ${label} - ${details}`);
    process.exitCode = 1;
  }
}

async function run() {
  console.log('================================================================');
  console.log('🛡️  HACKFORGE FINAL SECURITY & DEPLOYMENT-READINESS AUDIT SUITE');
  console.log('================================================================\n');

  // 1. Audit Security Headers & CORS on Gateway
  console.log('--- 1. Gateway CORS & Security Headers ---');
  const gwRes = await fetch(`${GATEWAY_URL}/health`, {
    headers: { Origin: 'http://localhost:5173' },
  });
  check('Gateway returns Access-Control-Allow-Origin', gwRes.headers.get('access-control-allow-origin') === 'http://localhost:5173');
  check('Gateway returns Access-Control-Allow-Credentials', gwRes.headers.get('access-control-allow-credentials') === 'true');
  check('Gateway enforces X-Content-Type-Options nosniff', gwRes.headers.get('x-content-type-options') === 'nosniff');
  check('Gateway enforces X-Frame-Options DENY', gwRes.headers.get('x-frame-options') === 'DENY');
  check('Gateway enforces X-XSS-Protection', gwRes.headers.get('x-xss-protection') === '1; mode=block');

  const optionsRes = await fetch(`${GATEWAY_URL}/api/hackathons`, {
    method: 'OPTIONS',
    headers: { Origin: 'http://localhost:5173', 'Access-Control-Request-Method': 'GET' },
  });
  check('Gateway handles OPTIONS preflight with 204 No Content', optionsRes.status === 204);

  // 2. Authenticate Users for RBAC and Chat checks
  console.log('\n--- 2. JWT Verification & Identity Integrity ---');
  const loginRes = await fetch(`${GATEWAY_URL}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-test-bypass-rate-limit': 'true' },
    body: JSON.stringify({ email: 'leader.alice@hackforge.test', password: 'TestLeader123!' }),
  });
  const aliceData = await loginRes.json();
  const aliceToken = aliceData.accessToken;
  check('Alice authenticated with valid JWT', Boolean(aliceToken));

  const bobLoginRes = await fetch(`${GATEWAY_URL}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-test-bypass-rate-limit': 'true' },
    body: JSON.stringify({ email: 'dev.bob@hackforge.test', password: 'TestDev123!' }),
  });
  const bobData = await bobLoginRes.json();
  const bobToken = bobData.accessToken;
  check('Bob authenticated with valid JWT', Boolean(bobToken));

  const mentorLoginRes = await fetch(`${GATEWAY_URL}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-test-bypass-rate-limit': 'true' },
    body: JSON.stringify({ email: 'mentor.marcus@hackforge.test', password: 'TestMentor123!' }),
  });
  const mentorData = await mentorLoginRes.json();
  const mentorToken = mentorData.accessToken;
  check('Marcus Mentor authenticated with valid JWT', Boolean(mentorToken));

  // Test Tampered Token
  const tamperedToken = aliceToken.slice(0, -6) + 'abcdef';
  const tamperedRes = await fetch(`${GATEWAY_URL}/api/users/profile`, {
    headers: { Authorization: `Bearer ${tamperedToken}` },
  });
  check('Tampered JWT is rejected with 401 Unauthorized', tamperedRes.status === 401);

  // Test Missing Token
  const noTokenRes = await fetch(`${GATEWAY_URL}/api/users/profile`);
  check('Missing JWT is rejected with 401 Unauthorized', noTokenRes.status === 401);

  // 3. Mentor Chat Room Authorization & Accepted Status Boundary
  console.log('\n--- 3. Mentor Chat Authorization & Lifecycle Boundaries ---');
  
  // Find active hackathon
  const hackRes = await (await fetch(`${GATEWAY_URL}/api/hackathons`)).json();
  const hackathonId = hackRes.hackathons?.[0]?._id;

  // Alice creates squad
  const teamRes = await (await fetch(`${GATEWAY_URL}/api/teams`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${aliceToken}` },
    body: JSON.stringify({
      name: `Audit Squad ${Date.now()}`,
      description: 'Security & Lifecycle Verification Squad',
      hackathonId,
      maximumMembers: 4,
    }),
  })).json();
  const teamId = teamRes.team?._id;
  check('Alice initialized squad workspace', Boolean(teamId));

  const mentorId = mentorData.user.id || mentorData.user._id;

  // Create PENDING mentor request
  const pendingReqRes = await fetch(`${GATEWAY_URL}/api/matching/mentor-requests`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${aliceToken}` },
    body: JSON.stringify({
      teamId,
      mentorId,
      message: 'Need help with high-concurrency architecture',
    }),
  });
  const pendingReqData = await pendingReqRes.json();
  const pendingRequestId = pendingReqData.request?._id;
  check('Created PENDING mentorship request', Boolean(pendingRequestId), JSON.stringify(pendingReqData));

  // Try accessing chat for PENDING request -> MUST BE FORBIDDEN (403)!
  const pendingChatRes = await fetch(`${GATEWAY_URL}/api/chat/messages/mentor_${pendingRequestId}`, {
    headers: { Authorization: `Bearer ${mentorToken}` },
  });
  check('Security Boundary: PENDING mentorship chat is blocked with 403 Forbidden', pendingChatRes.status === 403);

  // Now mentor accepts the request
  const acceptRes = await fetch(`${GATEWAY_URL}/api/matching/mentor-requests/${pendingRequestId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${mentorToken}` },
    body: JSON.stringify({ status: 'ACCEPTED' }),
  });
  check('Mentor accepted mentorship request', acceptRes.status === 200);

  // Try accessing chat for ACCEPTED request -> MUST BE GRANTED (200)!
  const acceptedChatRes = await fetch(`${GATEWAY_URL}/api/chat/messages/mentor_${pendingRequestId}`, {
    headers: { Authorization: `Bearer ${mentorToken}` },
  });
  check('Security Boundary: ACCEPTED mentorship chat is granted with 200 OK', acceptedChatRes.status === 200);

  // Verify unrelated user (Bob, not on team) receives 403
  const unrelatedChatRes = await fetch(`${GATEWAY_URL}/api/chat/messages/mentor_${pendingRequestId}`, {
    headers: { Authorization: `Bearer ${bobToken}` },
  });
  check('Security Boundary: Unrelated user receives 403 Forbidden on mentor room', unrelatedChatRes.status === 403);

  // 4. Rate Limiter Production Invariant Audit
  console.log('\n--- 4. Rate Limiter Security & Production Invariant ---');
  const fs = require('fs');
  const rateLimiterCode = fs.readFileSync('services/auth-user-service/src/utils/rateLimiter.js', 'utf8');
  const hasStrictCheck = rateLimiterCode.includes("process.env.NODE_ENV === 'test' || process.env.NODE_ENV === 'development'") ||
                         rateLimiterCode.includes("isTestOrDev");
  check('Rate limiter strictly forbids header bypass in production environment', hasStrictCheck);

  // 5. GitHub OAuth Security & Disconnect Verification
  console.log('\n--- 5. GitHub OAuth Security & Token Privacy ---');
  const ghConnectRes = await fetch(`${GATEWAY_URL}/api/integrations/github/connect`, {
    headers: { Authorization: `Bearer ${bobToken}` },
  });
  const ghConnect = await ghConnectRes.json();
  check('OAuth authorization URL enforces state parameter', Boolean(ghConnect.state));

  const ghCallbackRes = await fetch(`${GATEWAY_URL}/api/integrations/github/callback?code=mock_audit_code&state=${ghConnect.state}`, {
    headers: { Authorization: `Bearer ${bobToken}` },
  });
  const ghCallback = await ghCallbackRes.json();
  check('OAuth callback processes and connects account', ghCallback.success === true);
  check('OAuth response does NOT leak raw accessToken', ghCallback.integration.accessToken === undefined);

  // Disconnect
  const ghDisconnectRes = await fetch(`${GATEWAY_URL}/api/integrations/github/disconnect`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${bobToken}` },
  });
  const ghDisconnect = await ghDisconnectRes.json();
  check('DELETE /github/disconnect returns 200 success', ghDisconnectRes.status === 200 && ghDisconnect.success === true);

  const ghSkillsRes = await fetch(`${GATEWAY_URL}/api/integrations/github/skills/${bobData.user.id || bobData.user._id}`);
  const ghSkills = await ghSkillsRes.json();
  check('Post-disconnect skill query reflects disconnected status', ghSkills.connected === false);

  // 6. Docker Compose Infrastructure Network Exposure Audit
  console.log('\n--- 6. Docker Compose Network Exposure Audit ---');
  const composeCode = fs.readFileSync('infrastructure/docker/docker-compose.yml', 'utf8');
  check('MongoDB port is bound strictly to 127.0.0.1 (not 0.0.0.0)', composeCode.includes('127.0.0.1:${MONGO_PORT:-27017}:27017'));
  check('Redis port is bound strictly to 127.0.0.1 (not 0.0.0.0)', composeCode.includes('127.0.0.1:${REDIS_PORT:-6379}:6379'));
  check('Kafka port is bound strictly to 127.0.0.1 (not 0.0.0.0)', composeCode.includes('127.0.0.1:${KAFKA_PORT:-9092}:9092'));

  console.log('\n================================================================');
  console.log(`🛡️  SECURITY AUDIT RESULTS: ${passed} / ${total} PASSED`);
  console.log('================================================================\n');

  if (passed !== total) {
    process.exit(1);
  }
}

run().catch((err) => {
  console.error('Fatal audit failure:', err);
  process.exit(1);
});
