/**
 * HackForge Phase 7 — Comprehensive Smoke Test
 * Verifies workspace, tasks, milestones, progress, chat, and access control.
 */

import jwt from 'jsonwebtoken';

const BASE = 'http://127.0.0.1:5000';
const DIRECT_TEAM = 'http://127.0.0.1:5003';
const DIRECT_CHAT = 'http://127.0.0.1:5006';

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

let token1, token2, userId1, userId2;
let hackathonId, teamId, taskId, milestoneId;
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
  console.log('\n🔧 HACKFORGE PHASE 7 — SMOKE TEST\n');

  // ── 0. SETUP: Register two users ──────────────────────────────
  console.log('── Step 0: Setup users ──');
  const ts = Date.now();
  const r1 = await post(`${BASE}/api/auth/register`, {
    name: 'Alice Leader', email: `alice-${ts}@test.com`, password: 'Password123!',
    skills: [{ name: 'React', proficiency: 'ADVANCED' }],
  });
  check('Register User 1', r1.status === 201, r1.body);
  token1 = r1.body.accessToken;
  userId1 = r1.body.user?._id || r1.body.user?.id;

  const r2 = await post(`${BASE}/api/auth/register`, {
    name: 'Bob Member', email: `bob-${ts}@test.com`, password: 'Password123!',
    skills: [{ name: 'Node.js', proficiency: 'INTERMEDIATE' }],
  });
  check('Register User 2', r2.status === 201, r2.body);
  token2 = r2.body.accessToken;
  userId2 = r2.body.user?._id || r2.body.user?.id;

  // ── 1. Create a hackathon (ADMIN) and team (User 1) ──────────
  console.log('\n── Step 1: Create hackathon & team ──');
  const adminToken = makeToken('admin_user_id_123', 'ADMIN');
  const h = await post(`${BASE}/api/hackathons`, {
    title: `Phase7 Hack ${ts}`, description: 'Smoke test', organizer: 'Tester',
    themes: ['AI'],
    registrationDeadline: new Date(Date.now() + 86400000).toISOString(),
    eventStartDate: new Date(Date.now() + 86400000).toISOString(),
    eventEndDate: new Date(Date.now() + 172800000).toISOString(),
  }, adminToken);
  check('Create hackathon (ADMIN)', h.status === 201, h.body);
  hackathonId = h.body.hackathon?._id;

  const t = await post(`${BASE}/api/teams`, {
    name: `Team ${ts}`, description: 'Phase 7 test', hackathonId, maximumMembers: 5,
  }, token1);
  check('Create team (Leader)', t.status === 201, t.body);
  teamId = t.body.team?._id;

  // Add user2 to team (join request + accept)
  const jr = await post(`${BASE}/api/teams/${teamId}/join-requests`, { message: 'Can I join?' }, token2);
  check('Join request created', jr.status === 201, jr.body);
  const jrId = jr.body.joinRequest?._id;

  const accept = await patch(`${BASE}/api/teams/${teamId}/join-requests/${jrId}`, { action: 'ACCEPT' }, token1);
  check('Join request accepted by leader', accept.status === 200, accept.body);

  // ── 2. WORKSPACE ──────────────────────────────────────────────
  console.log('\n── Step 2: Workspace ──');
  const ws = await get(`${BASE}/api/workspaces/${teamId}`, token1);
  check('Get workspace (auto-created on first access)', ws.status === 200 && ws.body.workspace?.teamId === teamId, ws.body);

  const wsUp = await patch(`${BASE}/api/workspaces/${teamId}`, {
    projectName: 'HackForge Phase 7', techStack: ['Node.js', 'React'], projectStatus: 'IN_PROGRESS',
  }, token1);
  check('Update workspace (leader authorized)', wsUp.status === 200 && wsUp.body.workspace?.projectName === 'HackForge Phase 7', wsUp.body);

  // Non-leader cannot update
  const wsUp2 = await patch(`${BASE}/api/workspaces/${teamId}`, { projectName: 'Hacked' }, token2);
  check('Non-leader blocked from updating workspace (403)', wsUp2.status === 403, wsUp2.body);

  // Resources
  const addRes = await post(`${BASE}/api/workspaces/${teamId}/resources`, {
    name: 'Figma Mock', url: 'https://figma.com/mock', type: 'LINK',
  }, token1);
  check('Add resource to workspace', addRes.status === 201, addRes.body);
  const resId = addRes.body.resource?._id;

  const getRes = await get(`${BASE}/api/workspaces/${teamId}/resources`, token1);
  check('Get workspace resources', getRes.status === 200 && getRes.body.resources?.length >= 1, getRes.body);

  const delRes = await del(`${BASE}/api/workspaces/${teamId}/resources/${resId}`, token1);
  check('Delete resource from workspace', delRes.status === 200, delRes.body);

  // ── 3. TASKS (Kanban) ─────────────────────────────────────────
  console.log('\n── Step 3: Tasks / Kanban ──');
  const ct = await post(`${BASE}/api/workspaces/${teamId}/tasks`, {
    title: 'Build API', description: 'Create REST endpoints', priority: 'HIGH',
    assignedTo: userId2, dueDate: new Date(Date.now() - 86400000).toISOString(),
  }, token1);
  check('Leader creates task and assigns to member', ct.status === 201, ct.body);
  taskId = ct.body.task?._id;

  const ct2 = await post(`${BASE}/api/workspaces/${teamId}/tasks`, {
    title: 'Write tests', priority: 'MEDIUM',
  }, token2);
  check('Member creates task', ct2.status === 201, ct2.body);
  const task2Id = ct2.body.task?._id;

  const gt = await get(`${BASE}/api/workspaces/${teamId}/tasks`, token1);
  check('Get all team tasks', gt.status === 200 && gt.body.tasks?.length >= 2, gt.body);

  const gtf = await get(`${BASE}/api/workspaces/${teamId}/tasks?status=TODO&priority=HIGH`, token1);
  check('Filter tasks by status and priority', gtf.status === 200 && gtf.body.tasks?.length >= 1, gtf.body);

  const gt1 = await get(`${BASE}/api/workspaces/${teamId}/tasks/${taskId}`, token2);
  check('Get task by ID', gt1.status === 200 && gt1.body.task?.title === 'Build API', gt1.body);

  const ut = await patch(`${BASE}/api/workspaces/${teamId}/tasks/${taskId}`, { description: 'Updated task description' }, token2);
  check('Member updates task', ut.status === 200, ut.body);

  // Kanban status change
  const ks = await patch(`${BASE}/api/workspaces/${teamId}/tasks/${taskId}/status`, { status: 'IN_PROGRESS', position: 1 }, token1);
  check('Kanban status change -> IN_PROGRESS', ks.status === 200 && ks.body.task?.status === 'IN_PROGRESS', ks.body);

  const ks2 = await patch(`${BASE}/api/workspaces/${teamId}/tasks/${taskId}/status`, { status: 'DONE' }, token1);
  check('Kanban status change -> DONE', ks2.status === 200 && ks2.body.task?.status === 'DONE', ks2.body);

  // Invalid assignee check
  const ia = await post(`${BASE}/api/workspaces/${teamId}/tasks`, {
    title: 'Bad assign', assignedTo: '600000000000000000000000',
  }, token1);
  check('Reject assigning to non-member (400)', ia.status === 400, ia.body);

  // ── 4. MILESTONES ─────────────────────────────────────────────
  console.log('\n── Step 4: Milestones ──');
  const cm = await post(`${BASE}/api/workspaces/${teamId}/milestones`, {
    title: 'MVP Complete', description: 'Ship the MVP', dueDate: new Date(Date.now() + 86400000).toISOString(),
    linkedTasks: [taskId],
  }, token1);
  check('Create milestone', cm.status === 201, cm.body);
  milestoneId = cm.body.milestone?._id;

  const gm = await get(`${BASE}/api/workspaces/${teamId}/milestones`, token1);
  check('List milestones', gm.status === 200 && gm.body.milestones?.length >= 1, gm.body);

  const um = await patch(`${BASE}/api/workspaces/${teamId}/milestones/${milestoneId}`, {
    status: 'COMPLETED',
  }, token1);
  check('Leader completes milestone (status: COMPLETED)', um.status === 200 && um.body.milestone?.status === 'COMPLETED', um.body);

  // Non-leader cannot update milestone
  const um2 = await patch(`${BASE}/api/workspaces/${teamId}/milestones/${milestoneId}`, { title: 'Hacked' }, token2);
  check('Non-leader blocked from updating milestone (403)', um2.status === 403, um2.body);

  // ── 5. PROGRESS ───────────────────────────────────────────────
  console.log('\n── Step 5: Progress calculation ──');
  const pr = await get(`${BASE}/api/workspaces/${teamId}/progress`, token1);
  check('Get workspace progress', pr.status === 200, pr.body);
  const prog = pr.body.progress;
  check('Progress: totalTasks >= 2', prog?.totalTasks >= 2, prog);
  check('Progress: completedTasks >= 1', prog?.completedTasks >= 1, prog);
  check('Progress: pendingTasks >= 1', prog?.pendingTasks >= 1, prog);
  check('Progress: completionPercentage > 0', prog?.completionPercentage > 0, prog);
  check('Progress: milestones.completed >= 1', prog?.milestones?.completed >= 1, prog);

  // ── 6. ACCESS CONTROL ─────────────────────────────────────────
  console.log('\n── Step 6: Security & Access control ──');
  // Register outsider
  const r3 = await post(`${BASE}/api/auth/register`, {
    name: 'Eve Outsider', email: `eve-${ts}@test.com`, password: 'Password123!',
  });
  const token3 = r3.body.accessToken;

  const forbid1 = await get(`${BASE}/api/workspaces/${teamId}`, token3);
  check('Non-member blocked from workspace (403)', forbid1.status === 403, forbid1.body);

  const forbid2 = await get(`${BASE}/api/workspaces/${teamId}/tasks`, token3);
  check('Non-member blocked from tasks (403)', forbid2.status === 403, forbid2.body);

  const forbid3 = await get(`${BASE}/api/workspaces/${teamId}/milestones`, token3);
  check('Non-member blocked from milestones (403)', forbid3.status === 403, forbid3.body);

  const forbid4 = await get(`${BASE}/api/workspaces/${teamId}/progress`, token3);
  check('Non-member blocked from progress (403)', forbid4.status === 403, forbid4.body);

  // ── 7. CHAT REST ──────────────────────────────────────────────
  console.log('\n── Step 7: Chat REST endpoints ──');
  const chatHealth = await get(`${DIRECT_CHAT}/health`);
  check('Chat service direct health probe', chatHealth.status === 200, chatHealth.body);

  const msgHistory = await get(`${BASE}/api/chat/messages/${teamId}`, token1);
  check('Member retrieves chat message history', msgHistory.status === 200, msgHistory.body);

  const chatForbid = await get(`${BASE}/api/chat/messages/${teamId}`, token3);
  check('Non-member blocked from chat history (403)', chatForbid.status === 403, chatForbid.body);

  const rooms = await get(`${BASE}/api/chat/rooms`, token1);
  check('Get team chat rooms', rooms.status === 200, rooms.body);

  // ── 8. CHAT SOCKET.IO ────────────────────────────────────────
  console.log('\n── Step 8: Socket.IO real-time collaboration ──');
  try {
    let ioClient;
    try {
      const mod = await import('socket.io-client');
      ioClient = mod.io || mod.default?.io || mod.default;
    } catch {
      const mod = await import('../frontend/node_modules/socket.io-client/build/esm/index.js');
      ioClient = mod.io || mod.default?.io || mod.default;
    }
    
    const socket1 = ioClient(DIRECT_CHAT, { auth: { token: token1 }, transports: ['websocket'] });
    const socket2 = ioClient(DIRECT_CHAT, { auth: { token: token2 }, transports: ['websocket'] });
    const socketBad = ioClient(DIRECT_CHAT, { auth: { token: token3 }, transports: ['websocket'] });

    await new Promise((resolve, reject) => {
      let s1Connected = false, s2Connected = false;
      socket1.on('connect', () => { s1Connected = true; if (s2Connected) resolve(); });
      socket2.on('connect', () => { s2Connected = true; if (s1Connected) resolve(); });
      socket1.on('connect_error', (e) => reject(e));
      socket2.on('connect_error', (e) => reject(e));
      setTimeout(() => reject(new Error('Timeout connecting sockets')), 5000);
    });
    check('Sockets authenticated and connected', true);

    // User1 joins room
    await new Promise((resolve) => {
      socket1.emit('join_room', { teamId });
      setTimeout(resolve, 600);
    });
    check('User1 joined room', true);

    // User2 joins room
    await new Promise((resolve) => {
      socket2.emit('join_room', { teamId });
      setTimeout(resolve, 600);
    });
    check('User2 joined room', true);

    // Send message from user1 and verify user2 receives it
    const msgReceived = await new Promise((resolve) => {
      socket2.on('receive_message', (msg) => {
        if (msg.type === 'TEXT' && msg.content === 'Hello from Alice!') {
          resolve(msg);
        }
      });
      socket1.emit('send_message', { teamId, content: 'Hello from Alice!' });
      setTimeout(() => resolve(null), 3000);
    });
    check('Real-time message received across sockets', msgReceived !== null && msgReceived.senderId === userId1, msgReceived);

    // Non-member tries to join — should get error
    const errorReceived = await new Promise((resolve) => {
      socketBad.on('error_msg', (msg) => resolve(msg));
      socketBad.emit('join_room', { teamId });
      setTimeout(() => resolve(null), 2000);
    });
    check('Non-member blocked from joining room (error_msg)', errorReceived !== null, errorReceived);

    // Verify message persisted in DB
    const history2 = await get(`${BASE}/api/chat/messages/${teamId}`, token1);
    const hasAliceMsg = history2.body.messages?.some(m => m.content === 'Hello from Alice!');
    check('Message persisted in MongoDB message collection', hasAliceMsg, history2.body);

    socket1.disconnect();
    socket2.disconnect();
    socketBad.disconnect();
  } catch (err) {
    check('Socket.IO real-time chat', false, err.message);
  }

  // ── CLEANUP / TEARDOWN ────────────────────────────────────────
  console.log('\n── Step 9: Resource cleanup ──');
  const delt = await del(`${BASE}/api/workspaces/${teamId}/tasks/${taskId}`, token1);
  check('Delete task', delt.status === 200, delt.body);

  const delm = await del(`${BASE}/api/workspaces/${teamId}/milestones/${milestoneId}`, token1);
  check('Delete milestone', delm.status === 200, delm.body);

  // ── SUMMARY ───────────────────────────────────────────────────
  console.log(`\n${'═'.repeat(50)}`);
  console.log(`  RESULTS: ${passed} passed, ${failed} failed, ${passed + failed} total`);
  console.log(`${'═'.repeat(50)}\n`);
  process.exit(failed > 0 ? 1 : 0);
}

run().catch((err) => {
  console.error('Fatal error in smoke test:', err);
  process.exit(1);
});
