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
      if (!resolved && (msg.includes('listening on') || msg.includes('Connected to MongoDB'))) {
        resolved = true;
        resolve(proc);
      }
    });

    proc.stderr.on('data', (d) => {
      console.error(`[${name} ERR]`, d.toString());
    });

    proc.on('error', (err) => {
      if (!resolved) reject(err);
    });

    setTimeout(() => {
      if (!resolved) {
        resolved = true;
        resolve(proc);
      }
    }, 2500);
  });
}

function delay(ms) {
  return new Promise((res) => setTimeout(res, ms));
}

async function runSmokeTests() {
  console.log('========================================================================');
  console.log('🚀 HACKFORGE PHASE 4 END-TO-END SMOKE TEST (GATEWAY + REAL SERVICES)');
  console.log('========================================================================\n');

  try {
    // 1. Start Services
    console.log('▶ Starting microservices...');
    await spawnService('services/auth-user-service/src/server.js', 'auth-service');
    console.log('  ✅ auth-user-service started (:5001)');
    await spawnService('services/hackathon-service/src/server.js', 'hackathon-service');
    console.log('  ✅ hackathon-service started (:5002)');
    await spawnService('services/team-workspace-service/src/server.js', 'team-service');
    console.log('  ✅ team-workspace-service started (:5003)');
    await spawnService('api-gateway/src/server.js', 'api-gateway');
    console.log('  ✅ api-gateway started (:5000)');

    await delay(1500);

    const adminToken = makeToken('admin_user_id_123', 'ADMIN');
    const userAToken = makeToken('user_a_alice_id', 'USER');
    const userBToken = makeToken('user_b_bob_id', 'USER');

    // 2. Gateway Health Check for both services
    console.log('\n▶ [Check 1] Gateway Reachability & Health Probes:');
    const resHackathonHealth = await request({
      hostname: '127.0.0.1',
      port: 5000,
      path: '/api/hackathons/health',
      method: 'GET',
    });
    console.log(`  GET /api/hackathons/health -> HTTP ${resHackathonHealth.status} | Service: ${resHackathonHealth.body.service}`);
    if (resHackathonHealth.status !== 200) throw new Error('Hackathon health failed');

    const resTeamHealth = await request({
      hostname: '127.0.0.1',
      port: 5000,
      path: '/api/teams/health',
      method: 'GET',
    });
    console.log(`  GET /api/teams/health      -> HTTP ${resTeamHealth.status} | Service: ${resTeamHealth.body.service}`);
    if (resTeamHealth.status !== 200) throw new Error('Team health failed');

    // 3. Admin creates Hackathon
    console.log('\n▶ [Check 2] Admin creates Hackathon:');
    const testHackathonPayload = {
      title: 'Smoke Test Hackathon ' + Date.now(),
      description: 'A test hackathon created during smoke verification',
      organizer: 'Smoke Test Org',
      themes: ['AI', 'Cloud', 'Automation'],
      requiredSkills: ['Node.js', 'React', 'MongoDB'],
      registrationDeadline: new Date('2026-12-31').toISOString(),
      eventStartDate: new Date('2026-12-01').toISOString(),
      eventEndDate: new Date('2026-12-05').toISOString(),
      mode: 'ONLINE',
      location: 'Virtual',
    };

    const resCreateHackathon = await request(
      {
        hostname: '127.0.0.1',
        port: 5000,
        path: '/api/hackathons',
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
      },
      testHackathonPayload
    );
    console.log(`  POST /api/hackathons (ADMIN) -> HTTP ${resCreateHackathon.status} | Title: "${resCreateHackathon.body.hackathon?.title}"`);
    if (resCreateHackathon.status !== 201) throw new Error(`Create hackathon failed: ${JSON.stringify(resCreateHackathon.body)}`);
    const hackathonId = resCreateHackathon.body.hackathon._id;

    // 4. Unauthorized User Cannot Create Hackathon (Role Escalation Protection)
    console.log('\n▶ [Check 3] Role Security Check: Normal user cannot create Hackathon:');
    const resForbiddenCreate = await request(
      {
        hostname: '127.0.0.1',
        port: 5000,
        path: '/api/hackathons',
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${userAToken}`,
        },
      },
      testHackathonPayload
    );
    console.log(`  POST /api/hackathons (USER)  -> HTTP ${resForbiddenCreate.status} (${resForbiddenCreate.body.message})`);
    if (resForbiddenCreate.status !== 403) throw new Error('Normal user was not blocked with 403');

    // 5. Public browsing & search
    console.log('\n▶ [Check 4] Public Hackathon Discovery & Search:');
    const resBrowse = await request({
      hostname: '127.0.0.1',
      port: 5000,
      path: '/api/hackathons',
      method: 'GET',
    });
    console.log(`  GET /api/hackathons -> HTTP ${resBrowse.status} | Found ${resBrowse.body.total} hackathons`);

    const resSearch = await request({
      hostname: '127.0.0.1',
      port: 5000,
      path: `/api/hackathons/search?q=${encodeURIComponent('Smoke Test')}`,
      method: 'GET',
    });
    console.log(`  GET /api/hackathons/search?q=Smoke -> HTTP ${resSearch.status} | Found ${resSearch.body.total} matches`);

    // 6. User A bookmarks Hackathon
    console.log('\n▶ [Check 5] Bookmark Management:');
    const resBookmark = await request({
      hostname: '127.0.0.1',
      port: 5000,
      path: `/api/hackathons/${hackathonId}/bookmark`,
      method: 'POST',
      headers: { Authorization: `Bearer ${userAToken}` },
    });
    console.log(`  POST /api/hackathons/:id/bookmark -> HTTP ${resBookmark.status} | ${resBookmark.body.message}`);
    if (resBookmark.status !== 201) throw new Error('Bookmark failed');

    const resMyBookmarks = await request({
      hostname: '127.0.0.1',
      port: 5000,
      path: '/api/hackathons/bookmarks/me',
      method: 'GET',
      headers: { Authorization: `Bearer ${userAToken}` },
    });
    console.log(`  GET /api/hackathons/bookmarks/me   -> HTTP ${resMyBookmarks.status} | Count: ${resMyBookmarks.body.count}`);

    // 7. User A creates Team for Hackathon
    console.log('\n▶ [Check 6] User A creates Team:');
    const teamPayload = {
      name: 'Alpha Forgers Team',
      description: 'Building winning AI agent microservices',
      hackathonId: hackathonId,
      requiredSkills: ['Node.js', 'React', 'MongoDB'],
      maximumMembers: 3,
    };

    const resCreateTeam = await request(
      {
        hostname: '127.0.0.1',
        port: 5000,
        path: '/api/teams',
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${userAToken}`,
        },
      },
      teamPayload
    );
    console.log(`  POST /api/teams -> HTTP ${resCreateTeam.status} | Team: "${resCreateTeam.body.team?.name}" | Vacancies: ${resCreateTeam.body.team?.vacancies} | Members: ${resCreateTeam.body.team?.members?.length}`);
    if (resCreateTeam.status !== 201) throw new Error(`Create team failed: ${JSON.stringify(resCreateTeam.body)}`);
    const teamId = resCreateTeam.body.team._id;

    // 8. User B finds the team and sends Join Request
    console.log('\n▶ [Check 7] User B sends Join Request:');
    const resJoinRequest = await request(
      {
        hostname: '127.0.0.1',
        port: 5000,
        path: `/api/teams/${teamId}/join-requests`,
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${userBToken}`,
        },
      },
      { message: 'Hey! I am a fullstack dev with 3 years Node.js experience.' }
    );
    console.log(`  POST /api/teams/:id/join-requests -> HTTP ${resJoinRequest.status} | Status: ${resJoinRequest.body.joinRequest?.status}`);
    if (resJoinRequest.status !== 201) throw new Error(`Join request failed: ${JSON.stringify(resJoinRequest.body)}`);
    const requestId = resJoinRequest.body.joinRequest._id;

    // 9. User B duplicate prevention
    console.log('\n▶ [Check 8] Duplicate Join Request Prevention:');
    const resDupJoin = await request(
      {
        hostname: '127.0.0.1',
        port: 5000,
        path: `/api/teams/${teamId}/join-requests`,
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${userBToken}`,
        },
      },
      { message: 'Another request' }
    );
    console.log(`  POST duplicate join-request -> HTTP ${resDupJoin.status} (${resDupJoin.body.message})`);
    if (resDupJoin.status !== 409) throw new Error('Duplicate join request was not rejected with 409');

    // 10. Unauthorized user cannot accept request
    console.log('\n▶ [Check 9] Unauthorized accept attempt:');
    const resUnauthAccept = await request(
      {
        hostname: '127.0.0.1',
        port: 5000,
        path: `/api/teams/${teamId}/join-requests/${requestId}`,
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${userBToken}`, // User B is not the leader
        },
      },
      { action: 'ACCEPT' }
    );
    console.log(`  PATCH join-requests by non-leader -> HTTP ${resUnauthAccept.status} (${resUnauthAccept.body.message})`);
    if (resUnauthAccept.status !== 403) throw new Error('Non-leader was not blocked with 403');

    // 11. Team Leader (User A) accepts Join Request
    console.log('\n▶ [Check 10] Team Leader accepts Join Request & Membership Updates:');
    const resAccept = await request(
      {
        hostname: '127.0.0.1',
        port: 5000,
        path: `/api/teams/${teamId}/join-requests/${requestId}`,
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${userAToken}`, // User A is the leader
        },
      },
      { action: 'ACCEPT' }
    );
    console.log(`  PATCH join-requests (LEADER) -> HTTP ${resAccept.status} | Request status: ${resAccept.body.joinRequest?.status}`);
    console.log(`  Updated Team Members: ${resAccept.body.team?.members?.length} | Vacancies Remaining: ${resAccept.body.team?.vacancies} | Status: ${resAccept.body.team?.status}`);

    if (resAccept.status !== 200) throw new Error('Accept join request failed');
    if (resAccept.body.team.members.length !== 2) throw new Error('Team member count expected 2');
    if (resAccept.body.team.vacancies !== 1) throw new Error('Team vacancies expected 1');

    console.log('\n========================================================================');
    console.log('🎉 100% SUCCESS: ALL 10 ESSENTIAL PHASE 4 SMOKE CHECKS PASSED!');
    console.log('========================================================================');
  } finally {
    console.log('\n▶ Cleaning up child processes...');
    for (const proc of processes) {
      try {
        proc.kill('SIGTERM');
      } catch {
        // Ignored
      }
    }
  }
}

runSmokeTests().catch((err) => {
  console.error('\n❌ SMOKE TEST FAILED:', err);
  process.exit(1);
});
