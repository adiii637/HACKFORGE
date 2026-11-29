/**
 * Focused Admin & Hackathon Management Smoke Test
 *
 * Verifies:
 * 1. Public registration cannot escalate to ADMIN
 * 2. Provisioned ADMIN login succeeds with ADMIN role
 * 3. Normal USER is blocked (403) from creating/updating/deleting hackathons
 * 4. Draft hackathons are hidden from public discovery & detail endpoints
 * 5. ADMIN can create (draft), edit, publish, unpublish, view stats, and delete hackathons
 */

const GATEWAY_URL = 'http://127.0.0.1:5000';
const ADMIN_EMAIL = process.env.ADMIN_EMAIL || 'admin@hackforge.dev';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'AdminPass123!';

let passed = 0;
let failed = 0;

function assert(condition, message) {
  if (condition) {
    console.log(`  ✅ PASS: ${message}`);
    passed++;
  } else {
    console.error(`  ❌ FAIL: ${message}`);
    failed++;
  }
}

async function request(path, options = {}) {
  const res = await fetch(`${GATEWAY_URL}${path}`, options);
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data };
}

async function run() {
  console.log('================================================================');
  console.log('🔐 HACKFORGE ADMIN & HACKATHON MANAGEMENT SMOKE TEST');
  console.log('================================================================\n');

  const ts = Date.now();

  // 1. Public registration must NOT allow ADMIN escalation
  const regRes = await request('/api/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Normal User',
      email: `user_${ts}@test.com`,
      password: 'Password123!',
      role: 'ADMIN',
    }),
  });
  assert(regRes.status === 201 && regRes.data?.user?.role === 'USER', 'Public registration forces role=USER even when role=ADMIN is supplied');
  const userToken = regRes.data?.accessToken;

  // 2. Provisioned ADMIN login
  const adminLoginRes = await request('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: ADMIN_EMAIL,
      password: ADMIN_PASSWORD,
    }),
  });
  assert(adminLoginRes.status === 200 && adminLoginRes.data?.user?.role === 'ADMIN', 'Provisioned ADMIN logs in successfully via /api/auth/login');
  const adminToken = adminLoginRes.data?.accessToken;

  const userHeaders = { 'Content-Type': 'application/json', Authorization: `Bearer ${userToken}` };
  const adminHeaders = { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` };

  // 3. Normal USER blocked from creating hackathon
  const userCreateRes = await request('/api/hackathons', {
    method: 'POST',
    headers: userHeaders,
    body: JSON.stringify({
      title: `Unauthorized Hack ${ts}`,
      description: 'Should fail',
      organizer: 'Attacker',
      registrationDeadline: new Date(Date.now() + 86400000).toISOString(),
      eventStartDate: new Date(Date.now() + 86400000).toISOString(),
      eventEndDate: new Date(Date.now() + 172800000).toISOString(),
    }),
  });
  assert(userCreateRes.status === 403, 'Normal USER receives 403 Forbidden on POST /api/hackathons');

  // 4. ADMIN creates a DRAFT hackathon
  const draftTitle = `Draft Admin Hack ${ts}`;
  const createRes = await request('/api/hackathons', {
    method: 'POST',
    headers: adminHeaders,
    body: JSON.stringify({
      title: draftTitle,
      description: 'Admin-created draft hackathon',
      organizer: 'HackForge Admin',
      themes: ['AI', 'Cloud'],
      eligibility: 'All developers',
      registrationUrl: 'https://hackforge.dev/apply',
      registrationDeadline: new Date(Date.now() + 86400000).toISOString(),
      eventStartDate: new Date(Date.now() + 172800000).toISOString(),
      eventEndDate: new Date(Date.now() + 259200000).toISOString(),
      prizes: [{ place: '1st Place', amount: '$5,000' }],
      problemStatements: [{ title: 'AI Agent', description: 'Build an autonomous agent' }],
      status: 'UPCOMING',
      isPublished: false,
    }),
  });
  assert(createRes.status === 201 && createRes.data?.hackathon?.isPublished === false, 'ADMIN creates draft hackathon (isPublished=false)');
  const hackId = createRes.data?.hackathon?._id;

  // 5. Draft hidden from public & normal user (even with includeDrafts=true)
  const publicSearchRes = await request(`/api/hackathons/search?q=${encodeURIComponent(draftTitle)}`);
  assert(publicSearchRes.status === 200 && publicSearchRes.data?.hackathons?.length === 0, 'Draft hackathon is hidden from public search');

  const userListDraftsRes = await request('/api/hackathons?includeDrafts=true&limit=50', { headers: userHeaders });
  const userSeesDraft = (userListDraftsRes.data?.hackathons || []).some((h) => h._id === hackId);
  assert(!userSeesDraft && !userListDraftsRes.data?.stats, 'Normal USER cannot bypass draft filter with ?includeDrafts=true');

  const publicDetailRes = await request(`/api/hackathons/${hackId}`);
  assert(publicDetailRes.status === 404, 'Draft hackathon detail returns 404 for public callers');

  // 6. ADMIN sees draft + stats
  const adminListRes = await request('/api/hackathons?includeDrafts=true&limit=50', { headers: adminHeaders });
  const adminSeesDraft = (adminListRes.data?.hackathons || []).some((h) => h._id === hackId);
  assert(
    adminListRes.status === 200 &&
      adminSeesDraft &&
      typeof adminListRes.data?.stats?.total === 'number' &&
      adminListRes.data?.stats?.draft >= 1,
    'ADMIN sees draft hackathon and stats (total, published, draft)'
  );

  // 7. Normal USER blocked from updating or deleting
  const userPatchRes = await request(`/api/hackathons/${hackId}`, {
    method: 'PATCH',
    headers: userHeaders,
    body: JSON.stringify({ isPublished: true }),
  });
  assert(userPatchRes.status === 403, 'Normal USER receives 403 Forbidden on PATCH /api/hackathons/:id');

  const userDelRes = await request(`/api/hackathons/${hackId}`, {
    method: 'DELETE',
    headers: userHeaders,
  });
  assert(userDelRes.status === 403, 'Normal USER receives 403 Forbidden on DELETE /api/hackathons/:id');

  // 8. ADMIN edits & publishes hackathon -> becomes visible publicly
  const publishRes = await request(`/api/hackathons/${hackId}`, {
    method: 'PATCH',
    headers: adminHeaders,
    body: JSON.stringify({
      title: `${draftTitle} Published`,
      isPublished: true,
    }),
  });
  assert(publishRes.status === 200 && publishRes.data?.hackathon?.isPublished === true, 'ADMIN edits and publishes hackathon');

  const publicVisibleRes = await request(`/api/hackathons/${hackId}`);
  assert(publicVisibleRes.status === 200 && publicVisibleRes.data?.hackathon?._id === hackId, 'Published hackathon is publicly visible via GET /api/hackathons/:id');

  // 9. ADMIN unpublishes & deletes hackathon
  const unpublishRes = await request(`/api/hackathons/${hackId}`, {
    method: 'PATCH',
    headers: adminHeaders,
    body: JSON.stringify({ isPublished: false }),
  });
  assert(unpublishRes.status === 200 && unpublishRes.data?.hackathon?.isPublished === false, 'ADMIN unpublishes hackathon');

  const deleteRes = await request(`/api/hackathons/${hackId}`, {
    method: 'DELETE',
    headers: adminHeaders,
  });
  assert(deleteRes.status === 200, 'ADMIN deletes hackathon');

  console.log('\n================================================================');
  console.log(`Admin Smoke Test Results: ${passed} PASSED, ${failed} FAILED`);
  console.log('================================================================\n');

  if (failed > 0) process.exit(1);
}

run().catch((err) => {
  console.error('Smoke test failed:', err);
  process.exit(1);
});
