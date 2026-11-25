import { spawn } from 'child_process';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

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

function spawnService(script, name, extraEnv = {}) {
  return new Promise((resolve, reject) => {
    const proc = spawn(process.execPath, [path.join(rootDir, script)], {
      cwd: rootDir,
      env: { ...process.env, NODE_ENV: 'test', HOST: '127.0.0.1', ...extraEnv },
      stdio: ['ignore', 'pipe', 'pipe'],
    });

    processes.push(proc);
    let resolved = false;

    const checkReady = (d) => {
      const msg = d.toString();
      if (!resolved && msg.includes('listening on')) {
        resolved = true;
        resolve(proc);
      }
    };

    proc.stdout.on('data', checkReady);
    proc.stderr.on('data', checkReady);
    proc.on('error', (err) => {
      if (!resolved) {
        resolved = true;
        reject(err);
      }
    });

    setTimeout(() => {
      if (!resolved) {
        resolved = true;
        resolve(proc);
      }
    }, 5000);
  });
}

function delay(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function killProc(proc) {
  if (!proc) return;
  try {
    proc.kill('SIGTERM');
  } catch {}
}

async function shutdownAll() {
  for (const proc of processes) {
    await killProc(proc);
  }
}

async function registerUser(name, email, password) {
  const res = await request(
    {
      hostname: '127.0.0.1',
      port: 5000,
      path: '/api/auth/register',
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    },
    { name, email, password }
  );
  if (res.status !== 201) {
    throw new Error(`Register failed (${res.status}): ${JSON.stringify(res.body)}`);
  }
  return { user: res.body.user, token: res.body.accessToken };
}

async function run() {
  console.log('====================================================');
  console.log('   HACKFORGE PHASE 6 SMOKE TEST — MATCHING + REDIS  ');
  console.log('====================================================\n');

  let matchingProc = null;

  try {
    console.log('[1/8] Spawning Gateway, Auth, Team, and Matching Services...');
    await spawnService('api-gateway/src/server.js', 'API Gateway');
    await spawnService('services/auth-user-service/src/server.js', 'Auth Service');
    await spawnService('services/team-workspace-service/src/server.js', 'Team Service');
    matchingProc = await spawnService('services/matching-service/src/server.js', 'Matching Service');

    await delay(1500);

    // 2. Gateway -> Matching health check
    console.log('\n[2/8] Verifying Gateway -> Matching Service connectivity...');
    const healthRes = await request({
      hostname: '127.0.0.1',
      port: 5000,
      path: '/api/matching/health',
      method: 'GET',
    });
    console.log(`- GET /api/matching/health: HTTP ${healthRes.status}`);
    if (healthRes.status !== 200) throw new Error('Matching Service health check failed');

    // Create Leader + Developer via real Auth Service
    const ts = Date.now();
    const leader = await registerUser('Leader Alice', `alice.${ts}@hackforge.test`, 'Password123!');
    const dev = await registerUser('Dev Bob', `bob.${ts}@hackforge.test`, 'Password123!');

    // Update Dev Bob's profile & skills
    await request(
      {
        hostname: '127.0.0.1',
        port: 5000,
        path: '/api/users/profile',
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${dev.token}`,
        },
      },
      {
        bio: 'Fullstack AI & Node.js engineer',
        experience: '3 years building scalable APIs',
        interests: ['AI', 'FinTech'],
        availability: 'AVAILABLE',
      }
    );

    await request(
      {
        hostname: '127.0.0.1',
        port: 5000,
        path: '/api/users/skills',
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${dev.token}`,
        },
      },
      {
        skills: [
          { name: 'Node.js', proficiency: 'EXPERT', yearsExperience: 3 },
          { name: 'React', proficiency: 'ADVANCED', yearsExperience: 2 },
        ],
      }
    );

    // Leader creates an open recruiting team and a CLOSED team
    const openTeamRes = await request(
      {
        hostname: '127.0.0.1',
        port: 5000,
        path: '/api/teams',
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${leader.token}`,
        },
      },
      {
        name: `AI FinTech Builders ${ts}`,
        description: 'Building an AI FinTech analytics platform',
        hackathonId: '507f191e810c19729de860aa',
        requiredSkills: ['Node.js', 'React', 'Python'],
        maximumMembers: 4,
      }
    );
    if (openTeamRes.status !== 201) {
      throw new Error(`Create open team failed (${openTeamRes.status}): ${JSON.stringify(openTeamRes.body)}`);
    }
    const openTeamId = openTeamRes.body.team._id;

    const closedTeamRes = await request(
      {
        hostname: '127.0.0.1',
        port: 5000,
        path: '/api/teams',
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${leader.token}`,
        },
      },
      {
        name: `Closed Team ${ts}`,
        description: 'Should never appear in recommendations',
        hackathonId: '507f191e810c19729de860aa',
        requiredSkills: ['Node.js'],
        maximumMembers: 4,
      }
    );
    if (closedTeamRes.status !== 201) {
      throw new Error(`Create closed team failed (${closedTeamRes.status}): ${JSON.stringify(closedTeamRes.body)}`);
    }
    const closedTeamId = closedTeamRes.body.team._id;

    // Mark second team CLOSED
    await request(
      {
        hostname: '127.0.0.1',
        port: 5000,
        path: `/api/teams/${closedTeamId}`,
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${leader.token}`,
        },
      },
      { status: 'CLOSED' }
    );

    // 3. Developer gets recommended teams
    console.log('\n[3/8] Testing Developer Team Recommendations & Explainability...');
    const recTeams1 = await request({
      hostname: '127.0.0.1',
      port: 5000,
      path: '/api/matching/teams/recommended',
      method: 'GET',
      headers: { Authorization: `Bearer ${dev.token}` },
    });
    if (recTeams1.status !== 200) {
      throw new Error(`Recommended teams failed: ${JSON.stringify(recTeams1.body)}`);
    }

    const foundOpen = recTeams1.body.recommendations.find((r) => r.team.id === openTeamId);
    const foundClosed = recTeams1.body.recommendations.find((r) => r.team.id === closedTeamId);

    if (!foundOpen) throw new Error('Open recruiting team was not recommended to developer');
    if (foundClosed) throw new Error('Closed team was incorrectly included in recommendations');

    console.log(`- Found open team "${foundOpen.team.name}" | matchScore: ${foundOpen.matchScore}`);
    console.log(`  ✓ matchedSkills: ${JSON.stringify(foundOpen.matchedSkills)}`);
    console.log(`  ✓ missingSkills: ${JSON.stringify(foundOpen.missingSkills)}`);
    console.log(`  ✓ Closed team excluded properly`);

    // 4. Redis cache hit verification
    console.log('\n[4/8] Verifying Redis Caching & Cache Hit...');
    console.log(`- 1st call -> cacheHit: ${recTeams1.body.cacheHit}, redisAvailable: ${recTeams1.body.redisAvailable}`);
    const recTeams2 = await request({
      hostname: '127.0.0.1',
      port: 5000,
      path: '/api/matching/teams/recommended',
      method: 'GET',
      headers: { Authorization: `Bearer ${dev.token}` },
    });
    console.log(`- 2nd call -> cacheHit: ${recTeams2.body.cacheHit}, redisAvailable: ${recTeams2.body.redisAvailable}`);
    if (recTeams1.body.redisAvailable && !recTeams2.body.cacheHit) {
      throw new Error('Expected second call to hit Redis cache');
    }

    // 5. Team Compatibility endpoint
    console.log('\n[5/8] Testing Team Compatibility Endpoint...');
    const teamCompatRes = await request({
      hostname: '127.0.0.1',
      port: 5000,
      path: `/api/matching/teams/${openTeamId}/compatibility`,
      method: 'GET',
      headers: { Authorization: `Bearer ${dev.token}` },
    });
    if (teamCompatRes.status !== 200 || typeof teamCompatRes.body.matchScore !== 'number') {
      throw new Error('Team compatibility endpoint failed');
    }
    console.log(`  ✓ Team compatibility score: ${teamCompatRes.body.matchScore}`);

    // 6. Team Leader Recommended Developers & Privacy Check
    console.log('\n[6/8] Testing Team Leader Developer Recommendations & Privacy...');
    const recDevsRes = await request({
      hostname: '127.0.0.1',
      port: 5000,
      path: `/api/matching/teams/${openTeamId}/developers`,
      method: 'GET',
      headers: { Authorization: `Bearer ${leader.token}` },
    });
    if (recDevsRes.status !== 200) {
      throw new Error(`Recommended developers failed: ${JSON.stringify(recDevsRes.body)}`);
    }
    const devMatch = recDevsRes.body.recommendations.find((r) => r.developer.id === dev.user.id);
    if (!devMatch) throw new Error('Developer Bob not found in leader recommendations');
    if (devMatch.developer.email || devMatch.developer.passwordHash) {
      throw new Error('Privacy violation: email or passwordHash leaked in developer recommendation');
    }
    console.log(`  ✓ Developer "${devMatch.developer.name}" recommended with score: ${devMatch.matchScore} (no private PII leaked)`);

    // 7. Authorization Check: Non-leader blocked (403) + Leader evaluates specific developer
    console.log('\n[7/8] Testing Leader Authorization & Developer Compatibility...');
    const unauthDevsRes = await request({
      hostname: '127.0.0.1',
      port: 5000,
      path: `/api/matching/teams/${openTeamId}/developers`,
      method: 'GET',
      headers: { Authorization: `Bearer ${dev.token}` },
    });
    if (unauthDevsRes.status !== 403) {
      throw new Error(`Expected 403 for non-leader accessing team developers, got ${unauthDevsRes.status}`);
    }
    console.log(`  ✓ Non-leader blocked with HTTP ${unauthDevsRes.status}`);

    const devCompatRes = await request({
      hostname: '127.0.0.1',
      port: 5000,
      path: `/api/matching/developers/${dev.user.id}/compatibility?teamId=${openTeamId}`,
      method: 'GET',
      headers: { Authorization: `Bearer ${leader.token}` },
    });
    if (devCompatRes.status !== 200) {
      throw new Error(`Developer compatibility failed: ${JSON.stringify(devCompatRes.body)}`);
    }
    console.log(`  ✓ Leader evaluated Dev Bob compatibility: ${devCompatRes.body.matchScore}`);

    // 8. Resilience Check: Matching still works when Redis is unavailable
    console.log('\n[8/8] Testing Graceful Fallback When Redis Is Unavailable...');
    await killProc(matchingProc);
    await delay(500);

    // Respawn matching-service pointing to an unreachable Redis port
    await spawnService('services/matching-service/src/server.js', 'Matching Service (No Redis)', {
      REDIS_PORT: '6399',
    });
    await delay(1000);

    const noRedisRes = await request({
      hostname: '127.0.0.1',
      port: 5000,
      path: '/api/matching/teams/recommended',
      method: 'GET',
      headers: { Authorization: `Bearer ${dev.token}` },
    });
    if (noRedisRes.status !== 200 || noRedisRes.body.redisAvailable !== false) {
      throw new Error(`Graceful fallback failed: HTTP ${noRedisRes.status}, redisAvailable=${noRedisRes.body?.redisAvailable}`);
    }
    console.log(`  ✓ Matching API returned HTTP 200 cleanly without Redis (redisAvailable: false, cacheHit: false)`);

    console.log('\n====================================================');
    console.log('   🎉 ALL PHASE 6 SMOKE TESTS PASSED SUCCESSFULLY!  ');
    console.log('====================================================\n');
  } catch (err) {
    console.error('\n❌ Phase 6 smoke test failed:', err.message);
    process.exitCode = 1;
  } finally {
    await shutdownAll();
    setTimeout(() => process.exit(process.exitCode || 0), 800);
  }
}

run();
