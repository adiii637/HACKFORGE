const { Kafka } = require('../services/notification-service/node_modules/kafkajs');

const API_BASE = 'http://127.0.0.1:5000/api';
const KAFKA_BROKER = process.env.KAFKA_BROKER || 'localhost:9092';

const tests = [];
function assert(name, condition, details = '') {
  tests.push({ name, passed: !!condition, details });
  const icon = condition ? '✅ PASS' : '❌ FAIL';
  console.log(`  ${icon}: ${name} ${details ? '(' + details + ')' : ''}`);
}

async function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function login(email, password) {
  const res = await fetch(`${API_BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(`Login failed for ${email}: ${data.message}`);
  return {
    token: data.accessToken || data.data?.accessToken,
    user: data.user || data.data?.user,
  };
}

async function getNotifications(token) {
  const res = await fetch(`${API_BASE}/notifications`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const data = await res.json();
  return data.notifications || data.data || [];
}

async function getUnreadCount(token) {
  const res = await fetch(`${API_BASE}/notifications/unread-count`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const data = await res.json();
  return data.count;
}

async function runKafkaE2ETest() {
  console.log('================================================================');
  console.log('🚀 HACKFORGE — KAFKA & NOTIFICATIONS END-TO-END VERIFICATION');
  console.log('================================================================\n');

  // Step 0: Authenticate test users
  console.log('── Step 0: User Authentication ──');
  const alice = await login('leader.alice@hackforge.test', 'TestLeader123!');
  const bob = await login('dev.bob@hackforge.test', 'TestDev123!');
  const charlie = await login('dev.charlie@hackforge.test', 'TestDev123!');

  assert('Alice (Leader) authenticated', !!alice.token, `ID: ${alice.user.id}`);
  assert('Bob (Applicant) authenticated', !!bob.token, `ID: ${bob.user.id}`);
  assert('Charlie (Invitee) authenticated', !!charlie.token, `ID: ${charlie.user.id}`);

  // Fetch or create a test hackathon
  const hackRes = await fetch(`${API_BASE}/hackathons?limit=1`);
  const hackData = await hackRes.json();
  const hackathonId = (hackData.hackathons || hackData.data)?.[0]?._id;
  assert('Active hackathon resolved', !!hackathonId, `ID: ${hackathonId}`);

  // Step 1: Alice creates a new team -> TEAM_CREATED event
  console.log('\n── Step 1: TEAM_CREATED Event ──');
  const teamName = `Kafka Verified Team ${Date.now()}`;
  const teamRes = await fetch(`${API_BASE}/teams`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${alice.token}`,
    },
    body: JSON.stringify({
      name: teamName,
      description: 'Verifying Kafka event-driven notification stream',
      hackathonId,
      requiredSkills: ['Node.js', 'Kafka', 'React'],
      maximumMembers: 4,
    }),
  });
  const teamData = await teamRes.json();
  const team = teamData.team || teamData.data;
  assert('Team created by Alice', teamRes.status === 201 && !!team?._id, `Team ID: ${team?._id}`);

  // Wait for consumer
  await sleep(1500);
  const aliceNotifs1 = await getNotifications(alice.token);
  const teamCreatedNotif = aliceNotifs1.find(
    (n) => n.type === 'TEAM_CREATED' && n.message.includes(teamName)
  );
  assert(
    'Alice received TEAM_CREATED notification',
    !!teamCreatedNotif,
    `Title: "${teamCreatedNotif?.title}", Message: "${teamCreatedNotif?.message}"`
  );
  assert(
    'TEAM_CREATED recipient is Alice',
    teamCreatedNotif?.recipientId === alice.user.id
  );

  // Step 2: Bob sends a join request -> JOIN_REQUEST_CREATED event
  console.log('\n── Step 2: JOIN_REQUEST_CREATED Event ──');
  const joinRes = await fetch(`${API_BASE}/teams/${team._id}/join-requests`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${bob.token}`,
    },
    body: JSON.stringify({
      message: 'Hello Alice, excited to contribute Kafka streaming skills!',
    }),
  });
  const joinData = await joinRes.json();
  const requestId = joinData.joinRequest?._id || joinData.data?._id;
  assert('Bob sent join request', joinRes.status === 201 && !!requestId, `Request ID: ${requestId}`);

  await sleep(1500);
  const aliceNotifs2 = await getNotifications(alice.token);
  const joinCreatedNotif = aliceNotifs2.find(
    (n) => n.type === 'JOIN_REQUEST_CREATED' && n.message.includes(teamName)
  );
  assert(
    'Alice received JOIN_REQUEST_CREATED notification',
    !!joinCreatedNotif,
    `Title: "${joinCreatedNotif?.title}"`
  );
  assert(
    'Bob did NOT receive Alice\'s join request notification (User Isolation)',
    !(await getNotifications(bob.token)).some((n) => n.type === 'JOIN_REQUEST_CREATED' && n.recipientId === alice.user.id)
  );

  // Step 3: Alice accepts Bob's request -> JOIN_REQUEST_ACCEPTED event
  console.log('\n── Step 3: JOIN_REQUEST_ACCEPTED Event ──');
  const acceptRes = await fetch(`${API_BASE}/teams/${team._id}/join-requests/${requestId}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${alice.token}`,
    },
    body: JSON.stringify({ action: 'ACCEPT' }),
  });
  assert('Alice accepted Bob\'s join request', acceptRes.status === 200);

  await sleep(1500);
  const bobNotifs = await getNotifications(bob.token);
  const joinAcceptedNotif = bobNotifs.find(
    (n) => n.type === 'JOIN_REQUEST_ACCEPTED' && n.message.includes(teamName)
  );
  assert(
    'Bob received JOIN_REQUEST_ACCEPTED notification',
    !!joinAcceptedNotif,
    `Title: "${joinAcceptedNotif?.title}", Message: "${joinAcceptedNotif?.message}"`
  );
  assert(
    'JOIN_REQUEST_ACCEPTED recipient is Bob',
    joinAcceptedNotif?.recipientId === bob.user.id
  );

  // Step 4: Alice invites Charlie -> TEAM_INVITATION_CREATED event
  console.log('\n── Step 4: TEAM_INVITATION_CREATED Event ──');
  const inviteRes = await fetch(`${API_BASE}/teams/${team._id}/invitations`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${alice.token}`,
    },
    body: JSON.stringify({
      inviteeId: charlie.user.id,
      message: 'Join us Charlie for backend architecture!',
    }),
  });
  assert('Alice sent invitation to Charlie', inviteRes.status === 201);

  await sleep(1500);
  const charlieNotifs = await getNotifications(charlie.token);
  const inviteNotif = charlieNotifs.find(
    (n) => n.type === 'TEAM_INVITATION_CREATED' && n.message.includes(teamName)
  );
  assert(
    'Charlie received TEAM_INVITATION_CREATED notification',
    !!inviteNotif,
    `Title: "${inviteNotif?.title}"`
  );
  assert(
    'TEAM_INVITATION_CREATED recipient is Charlie',
    inviteNotif?.recipientId === charlie.user.id
  );

  // Step 5: Tasks Events -> TASK_CREATED, TASK_UPDATED, TASK_STATUS_CHANGED
  console.log('\n── Step 5: TASK Workspace Events (TASK_CREATED, TASK_UPDATED, TASK_STATUS_CHANGED) ──');
  // Charlie accepts invitation first so he is a team member
  const charlieInvitesRes = await fetch(`${API_BASE}/teams/${team._id}/invitations`, {
    headers: { Authorization: `Bearer ${charlie.token}` },
  });
  // Alice creates a task assigned to Bob
  const taskRes = await fetch(`${API_BASE}/workspaces/${team._id}/tasks`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${alice.token}`,
    },
    body: JSON.stringify({
      title: 'Build Kafka consumer telemetry monitor',
      description: 'Stream metrics to Redis and Socket.IO',
      assignedTo: bob.user.id,
      priority: 'HIGH',
      status: 'TODO',
    }),
  });
  const taskData = await taskRes.json();
  const task = taskData.task;
  assert('Alice created task assigned to Bob', taskRes.status === 201 && !!task?._id, `Task ID: ${task?._id}`);

  await sleep(1500);
  const bobNotifsAfterTask = await getNotifications(bob.token);
  const taskCreatedNotif = bobNotifsAfterTask.find(
    (n) => n.type === 'TASK_CREATED' && n.message.includes('telemetry monitor')
  );
  assert(
    'Bob received TASK_CREATED assignment notification',
    !!taskCreatedNotif,
    `Title: "${taskCreatedNotif?.title}", Recipient: ${taskCreatedNotif?.recipientId}`
  );

  // Bob updates task status -> TASK_STATUS_CHANGED
  const statusRes = await fetch(`${API_BASE}/workspaces/${team._id}/tasks/${task._id}/status`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${bob.token}`,
    },
    body: JSON.stringify({
      status: 'IN_PROGRESS',
    }),
  });
  assert('Bob updated task status to IN_PROGRESS', statusRes.status === 200);

  await sleep(1500);
  const aliceNotifsAfterStatus = await getNotifications(alice.token);
  const statusNotif = aliceNotifsAfterStatus.find(
    (n) => n.type === 'TASK_STATUS_CHANGED' && n.message.includes('IN_PROGRESS')
  );
  assert(
    'Alice (Leader) received TASK_STATUS_CHANGED notification',
    !!statusNotif,
    `Title: "${statusNotif?.title}"`
  );

  // Bob updates task description -> TASK_UPDATED
  const updateRes = await fetch(`${API_BASE}/workspaces/${team._id}/tasks/${task._id}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${bob.token}`,
    },
    body: JSON.stringify({
      description: 'Telemetry dashboard completed with real-time graphs',
    }),
  });
  assert('Bob updated task details', updateRes.status === 200);

  await sleep(1500);
  const aliceNotifsAfterUpdate = await getNotifications(alice.token);
  const taskUpdatedNotif = aliceNotifsAfterUpdate.find(
    (n) => n.type === 'TASK_UPDATED' && n.message.includes('telemetry monitor')
  );
  assert(
    'Alice (Leader) received TASK_UPDATED notification',
    !!taskUpdatedNotif,
    `Title: "${taskUpdatedNotif?.title}"`
  );

  // Step 6: Milestone completed -> MILESTONE_COMPLETED event
  console.log('\n── Step 6: MILESTONE_COMPLETED Workspace Event ──');
  // Alice creates milestone
  const msRes = await fetch(`${API_BASE}/workspaces/${team._id}/milestones`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${alice.token}`,
    },
    body: JSON.stringify({
      title: 'Sprint Alpha Delivery',
      dueDate: new Date(Date.now() + 86400000).toISOString(),
    }),
  });
  const msData = await msRes.json();
  const milestone = msData.milestone;
  assert('Alice created milestone', msRes.status === 201 && !!milestone?._id);

  // Alice (Leader) completes milestone
  const completeMsRes = await fetch(`${API_BASE}/workspaces/${team._id}/milestones/${milestone._id}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${alice.token}`,
    },
    body: JSON.stringify({
      status: 'COMPLETED',
    }),
  });
  assert('Alice (Leader) marked milestone COMPLETED', completeMsRes.status === 200);

  await sleep(1500);
  const aliceNotifsAfterMs = await getNotifications(alice.token);
  const msCompletedNotif = aliceNotifsAfterMs.find(
    (n) => n.type === 'MILESTONE_COMPLETED' && n.message.includes('Sprint Alpha Delivery')
  );
  assert(
    'Alice (Leader) received MILESTONE_COMPLETED notification',
    !!msCompletedNotif,
    `Title: "${msCompletedNotif?.title}"`
  );

  // Step 7: Notification management: unread count, mark-as-read, user isolation
  console.log('\n── Step 7: Unread Count, Mark-As-Read & Security ──');
  const unreadBefore = await getUnreadCount(alice.token);
  assert('Alice has unread notifications', unreadBefore > 0, `Unread count: ${unreadBefore}`);

  if (teamCreatedNotif) {
    // Charlie tries to mark Alice's notification as read (Cross-user security)
    const attackRes = await fetch(`${API_BASE}/notifications/${teamCreatedNotif._id}/read`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${charlie.token}` },
    });
    assert(
      'Cross-user notification isolation enforced (Charlie cannot mark Alice\'s notification)',
      attackRes.status === 404 || attackRes.status === 403,
      `Status: ${attackRes.status}`
    );

    // Alice marks single notification as read
    const readRes = await fetch(`${API_BASE}/notifications/${teamCreatedNotif._id}/read`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${alice.token}` },
    });
    assert('Alice marked single notification as read', readRes.status === 200);

    const unreadAfterSingle = await getUnreadCount(alice.token);
    assert(
      'Unread count decremented after single mark-as-read',
      unreadAfterSingle === unreadBefore - 1,
      `New count: ${unreadAfterSingle}`
    );
  }

  // Alice marks all as read
  const markAllRes = await fetch(`${API_BASE}/notifications/read-all`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${alice.token}` },
  });
  assert('Alice marked all notifications as read', markAllRes.status === 200);

  const unreadFinal = await getUnreadCount(alice.token);
  assert('Alice unread count is 0 after mark-all-read', unreadFinal === 0);

  // Step 8: Kafka Idempotency & Deduplication Check
  console.log('\n── Step 8: Kafka Idempotency & Replay Deduplication ──');
  const kafka = new Kafka({
    clientId: 'test-idempotency-publisher',
    brokers: [KAFKA_BROKER],
  });
  const producer = kafka.producer();
  await producer.connect();

  const duplicateEventId = teamCreatedNotif?.eventId || 'test-fixed-idempotency-uuid-123';
  const notifsCountBefore = (await getNotifications(alice.token)).length;

  // Replay identical event with same eventId
  await producer.send({
    topic: 'team-events',
    messages: [
      {
        key: alice.user.id,
        value: JSON.stringify({
          eventId: duplicateEventId,
          eventType: 'TEAM_CREATED',
          timestamp: new Date().toISOString(),
          recipientId: alice.user.id,
          actorId: alice.user.id,
          metadata: { teamName: 'Duplicate Test Team' },
        }),
      },
    ],
  });
  await producer.disconnect();

  await sleep(1500);
  const notifsCountAfter = (await getNotifications(alice.token)).length;
  assert(
    'Idempotency enforced: duplicate eventId was skipped (no duplicate created)',
    notifsCountAfter === notifsCountBefore,
    `Count before: ${notifsCountBefore}, Count after: ${notifsCountAfter}`
  );

  console.log('\n════════════════════════════════════════════════════════════════');
  const passedCount = tests.filter((t) => t.passed).length;
  console.log(`🎉 KAFKA E2E TEST RESULTS: ${passedCount} / ${tests.length} PASSED`);
  console.log('════════════════════════════════════════════════════════════════\n');
}

runKafkaE2ETest().catch((err) => {
  console.error('Fatal test error:', err);
  process.exit(1);
});
