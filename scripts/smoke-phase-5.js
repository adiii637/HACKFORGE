import { spawn } from 'child_process';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import jwt from 'jsonwebtoken';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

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

function request(options, body = null) {
  return new Promise((resolve, reject) => {
    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => (data += chunk));
      res.on('end', () => {
        let json;
        try {
          json = JSON.parse(data);
        } catch {
          json = data;
        }
        resolve({ status: res.statusCode, headers: res.headers, body: json });
      });
    });

    req.on('error', (err) => reject(err));
    if (body) {
      const payload = typeof body === 'string' ? body : JSON.stringify(body);
      req.write(payload);
    }
    req.end();
  });
}

const processes = [];

function spawnService(script, name) {
  return new Promise((resolve, reject) => {
    const proc = spawn(process.execPath, [path.join(rootDir, script)], {
      cwd: rootDir,
      env: { ...process.env, NODE_ENV: 'test', HOST: '127.0.0.1' },
      stdio: ['ignore', 'pipe', 'pipe'],
    });

    processes.push(proc);
    let resolved = false;

    proc.stdout.on('data', (d) => {
      const msg = d.toString();
      if (!resolved && msg.includes('listening on')) {
        resolved = true;
        resolve(proc);
      }
    });

    proc.stderr.on('data', (d) => {
      const msg = d.toString();
      if (!resolved && msg.includes('listening on')) {
        resolved = true;
        resolve(proc);
      }
    });

    proc.on('error', (err) => {
      if (!resolved) {
        resolved = true;
        reject(err);
      }
    });

    // Fallback timer if logs don't match pattern
    setTimeout(() => {
      if (!resolved) {
        resolved = true;
        resolve(proc);
      }
    }, 6000);
  });
}

function delay(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function shutdown() {
  console.log('\nStopping spawned smoke test processes...');
  for (const proc of processes) {
    try {
      proc.kill('SIGTERM');
    } catch {
      // ignore
    }
  }
}

async function run() {
  console.log('====================================================');
  console.log('   HACKFORGE PHASE 5 SMOKE TEST — KAFKA NOTIFICATIONS');
  console.log('====================================================\n');

  try {
    console.log('[1/7] Spawning API Gateway, Team Service, and Notification Service...');
    await spawnService('api-gateway/src/server.js', 'API Gateway');
    await spawnService('services/team-workspace-service/src/server.js', 'Team Service');
    await spawnService('services/notification-service/src/server.js', 'Notification Service');

    console.log('Waiting 3s for Kafka consumer connection and service stabilization...');
    await delay(3000);

    const userAId = '507f191e810c19729de86001';
    const userBId = '507f191e810c19729de86002';
    const userCId = '507f191e810c19729de86003';

    const tokenA = makeToken(userAId);
    const tokenB = makeToken(userBId);
    const tokenC = makeToken(userCId);

    // 1. Health checks via Gateway
    console.log('\n[2/7] Verifying Service Health via Gateway...');
    const gwHealth = await request({
      hostname: '127.0.0.1',
      port: 5000,
      path: '/health',
      method: 'GET',
    });
    console.log(`- Gateway /health: HTTP ${gwHealth.status}`);
    if (gwHealth.status !== 200) throw new Error('Gateway not healthy');

    const notifHealth = await request({
      hostname: '127.0.0.1',
      port: 5000,
      path: '/api/notifications/health',
      method: 'GET',
    });
    console.log(`- Notification /health via Gateway: HTTP ${notifHealth.status}`);
    if (notifHealth.status !== 200) throw new Error('Notification Service health check failed');

    // 2. Event 1: User A creates a team
    console.log('\n[3/7] User A creates a team (triggers Kafka TEAM_CREATED)...');
    const teamName = `Kafka Team ${Date.now()}`;
    const createTeamRes = await request(
      {
        hostname: '127.0.0.1',
        port: 5000,
        path: '/api/teams',
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${tokenA}`,
        },
      },
      {
        name: teamName,
        hackathonId: '507f191e810c19729de860aa',
        description: 'Testing Kafka notifications pipeline',
        maxMembers: 4,
      }
    );

    console.log(`- Create team HTTP: ${createTeamRes.status}`);
    if (createTeamRes.status !== 201) {
      throw new Error(`Failed to create team: ${JSON.stringify(createTeamRes.body)}`);
    }
    const teamId = createTeamRes.body.team?._id || createTeamRes.body.data?._id;
    console.log(`- Team created: ${teamId} ("${teamName}")`);

    // Allow consumer to read message from Kafka broker
    console.log('Waiting 2s for Kafka consumer to process TEAM_CREATED event...');
    await delay(2000);

    // Verify User A receives notification
    const userANotifs1 = await request({
      hostname: '127.0.0.1',
      port: 5000,
      path: '/api/notifications',
      method: 'GET',
      headers: { Authorization: `Bearer ${tokenA}` },
    });
    console.log(`- User A notifications count: ${userANotifs1.body.total}`);
    const teamCreatedNotif = userANotifs1.body.data.find((n) => n.type === 'TEAM_CREATED');
    if (!teamCreatedNotif) {
      throw new Error('TEAM_CREATED notification not received by User A');
    }
    console.log(`  ✓ Notification received: "${teamCreatedNotif.title}" - ${teamCreatedNotif.message}`);

    // 3. Event 2: User B sends join request
    console.log('\n[4/7] User B sends join request (triggers Kafka JOIN_REQUEST_CREATED)...');
    const joinReqRes = await request(
      {
        hostname: '127.0.0.1',
        port: 5000,
        path: `/api/teams/${teamId}/join-requests`,
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${tokenB}`,
        },
      },
      { message: 'I want to join your team with my Kafka skills!' }
    );
    console.log(`- Join request HTTP: ${joinReqRes.status}`);
    if (joinReqRes.status !== 201) {
      throw new Error(`Failed to create join request: ${JSON.stringify(joinReqRes.body)}`);
    }
    const requestId = joinReqRes.body.joinRequest?._id || joinReqRes.body.data?._id;

    console.log('Waiting 2s for Kafka consumer to process JOIN_REQUEST_CREATED event...');
    await delay(2000);

    // Verify team leader (User A) receives notification
    const userANotifs2 = await request({
      hostname: '127.0.0.1',
      port: 5000,
      path: '/api/notifications',
      method: 'GET',
      headers: { Authorization: `Bearer ${tokenA}` },
    });
    const joinReqNotif = userANotifs2.body.data.find((n) => n.type === 'JOIN_REQUEST_CREATED');
    if (!joinReqNotif) {
      throw new Error('JOIN_REQUEST_CREATED notification not received by team leader User A');
    }
    console.log(`  ✓ Leader notification received: "${joinReqNotif.title}" - ${joinReqNotif.message}`);

    // 4. Event 3: Leader accepts join request
    console.log('\n[5/7] Leader accepts join request (triggers Kafka JOIN_REQUEST_ACCEPTED)...');
    const acceptRes = await request(
      {
        hostname: '127.0.0.1',
        port: 5000,
        path: `/api/teams/${teamId}/join-requests/${requestId}`,
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${tokenA}`,
        },
      },
      { action: 'ACCEPT' }
    );
    console.log(`- Accept join request HTTP: ${acceptRes.status}`);
    if (acceptRes.status !== 200) {
      throw new Error(`Failed to accept join request: ${JSON.stringify(acceptRes.body)}`);
    }

    console.log('Waiting 2s for Kafka consumer to process JOIN_REQUEST_ACCEPTED event...');
    await delay(2000);

    // Verify applicant (User B) receives acceptance notification
    const userBNotifs = await request({
      hostname: '127.0.0.1',
      port: 5000,
      path: '/api/notifications',
      method: 'GET',
      headers: { Authorization: `Bearer ${tokenB}` },
    });
    const acceptedNotif = userBNotifs.body.data.find((n) => n.type === 'JOIN_REQUEST_ACCEPTED');
    if (!acceptedNotif) {
      throw new Error('JOIN_REQUEST_ACCEPTED notification not received by applicant User B');
    }
    console.log(`  ✓ Applicant notification received: "${acceptedNotif.title}" - ${acceptedNotif.message}`);

    // 5. Event 4: Team Invitation
    console.log('\n[6/7] Leader invites User C (triggers Kafka TEAM_INVITATION_CREATED)...');
    const inviteRes = await request(
      {
        hostname: '127.0.0.1',
        port: 5000,
        path: `/api/teams/${teamId}/invitations`,
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${tokenA}`,
        },
      },
      { inviteeId: userCId, message: 'Join our winning team!' }
    );
    console.log(`- Invite HTTP: ${inviteRes.status}`);
    if (inviteRes.status !== 201) {
      throw new Error(`Failed to create invitation: ${JSON.stringify(inviteRes.body)}`);
    }

    console.log('Waiting 2s for Kafka consumer to process TEAM_INVITATION_CREATED event...');
    await delay(2000);

    // Verify invitee (User C) receives invitation notification
    const userCNotifs = await request({
      hostname: '127.0.0.1',
      port: 5000,
      path: '/api/notifications',
      method: 'GET',
      headers: { Authorization: `Bearer ${tokenC}` },
    });
    const inviteNotif = userCNotifs.body.data.find((n) => n.type === 'TEAM_INVITATION_CREATED');
    if (!inviteNotif) {
      throw new Error('TEAM_INVITATION_CREATED notification not received by User C');
    }
    console.log(`  ✓ Invitee notification received: "${inviteNotif.title}" - ${inviteNotif.message}`);

    // 6. Test Notification Operations & Security Boundary
    console.log('\n[7/7] Testing Notification CRUD & Authorization Boundaries...');

    // A. Check unread count
    const unreadCountRes = await request({
      hostname: '127.0.0.1',
      port: 5000,
      path: '/api/notifications/unread-count',
      method: 'GET',
      headers: { Authorization: `Bearer ${tokenA}` },
    });
    console.log(`- User A unread count: ${unreadCountRes.body.count}`);
    if (unreadCountRes.body.count < 2) {
      throw new Error('Expected at least 2 unread notifications for User A');
    }

    // B. Mark single notification as read
    const markSingleRes = await request({
      hostname: '127.0.0.1',
      port: 5000,
      path: `/api/notifications/${teamCreatedNotif._id}/read`,
      method: 'PATCH',
      headers: { Authorization: `Bearer ${tokenA}` },
    });
    console.log(`- Mark single read HTTP: ${markSingleRes.status}, isRead: ${markSingleRes.body.data.isRead}`);
    if (!markSingleRes.body.data.isRead) {
      throw new Error('Notification was not marked as read');
    }

    // C. Security Boundary: User B tries to mark User A's notification as read
    const crossUserRes = await request({
      hostname: '127.0.0.1',
      port: 5000,
      path: `/api/notifications/${teamCreatedNotif._id}/read`,
      method: 'PATCH',
      headers: { Authorization: `Bearer ${tokenB}` },
    });
    console.log(`- Cross-user mark read blocked HTTP: ${crossUserRes.status} (Expected 404/403)`);
    if (crossUserRes.status !== 404 && crossUserRes.status !== 403) {
      throw new Error(`Security boundary failed: unauthorized user was able to modify notification: HTTP ${crossUserRes.status}`);
    }

    // D. Mark all as read
    const markAllRes = await request({
      hostname: '127.0.0.1',
      port: 5000,
      path: '/api/notifications/read-all',
      method: 'PATCH',
      headers: { Authorization: `Bearer ${tokenA}` },
    });
    console.log(`- Mark all read HTTP: ${markAllRes.status}, updatedCount: ${markAllRes.body.updatedCount}`);

    // Verify unread count is now 0
    const finalUnreadRes = await request({
      hostname: '127.0.0.1',
      port: 5000,
      path: '/api/notifications/unread-count',
      method: 'GET',
      headers: { Authorization: `Bearer ${tokenA}` },
    });
    console.log(`- User A final unread count: ${finalUnreadRes.body.count} (Expected 0)`);
    if (finalUnreadRes.body.count !== 0) {
      throw new Error('Expected 0 unread notifications after mark-all-as-read');
    }

    console.log('\n====================================================');
    console.log('   🎉 ALL PHASE 5 SMOKE TESTS PASSED SUCCESSFULLY!  ');
    console.log('====================================================\n');
  } catch (err) {
    console.error('\n❌ Smoke test failed:', err.message);
    process.exitCode = 1;
  } finally {
    await shutdown();
    // Allow clean teardown of network sockets
    setTimeout(() => process.exit(process.exitCode || 0), 1000);
  }
}

run();
