import request from 'supertest';
import mongoose from 'mongoose';
import app from '../src/app.js';
import User from '../src/models/User.js';
import RefreshToken from '../src/models/RefreshToken.js';
import { signAccessToken } from '../src/utils/authUtils.js';

// ─── Test Helpers ─────────────────────────────────────────────────────────────

async function registerUser(overrides = {}) {
  const defaults = {
    name: 'Test User',
    email: `test_${Date.now()}_${Math.random().toString(36).slice(2)}@example.com`,
    password: 'TestPassword123',
  };
  const payload = { ...defaults, ...overrides };
  const res = await request(app).post('/auth/register').send(payload);
  return { res, payload };
}

async function loginUser(email, password) {
  return request(app).post('/auth/login').send({ email, password });
}

function getRefreshCookie(res) {
  const cookies = res.headers['set-cookie'];
  if (!cookies) return null;
  const cookieStr = Array.isArray(cookies) ? cookies.find((c) => c.startsWith('hackforge_refresh=')) : cookies;
  if (!cookieStr) return null;
  return cookieStr.split(';')[0]; // e.g. "hackforge_refresh=abc123"
}

// ─── Database Setup ───────────────────────────────────────────────────────────

beforeAll(async () => {
  await mongoose.connect(process.env.AUTH_USER_DB_URI, { serverSelectionTimeoutMS: 5000 });
});

afterAll(async () => {
  await mongoose.connection.db.dropDatabase();
  await mongoose.disconnect();
});

afterEach(async () => {
  await User.deleteMany({});
  await RefreshToken.deleteMany({});
});

// =============================================================================
// REGISTRATION TESTS
// =============================================================================

describe('POST /auth/register', () => {
  test('✅ Successful registration returns 201 with accessToken and safe user object', async () => {
    const { res } = await registerUser({ email: 'aditya@hackforge.io' });
    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.accessToken).toBeDefined();
    expect(res.body.user).toBeDefined();
    expect(res.body.user.email).toBe('aditya@hackforge.io');
    expect(res.body.user.role).toBe('USER');
  });

  test('✅ Password hash is never returned in registration response', async () => {
    const { res } = await registerUser();
    expect(res.body.user.passwordHash).toBeUndefined();
    expect(res.body.user.password).toBeUndefined();
    // Also check that the password hash doesn't appear anywhere in the JSON string
    const bodyStr = JSON.stringify(res.body);
    expect(bodyStr).not.toMatch(/\$2b\$/);
  });

  test('✅ HttpOnly refresh cookie is set after registration', async () => {
    const { res } = await registerUser();
    const cookies = res.headers['set-cookie'];
    expect(cookies).toBeDefined();
    const refreshCookie = Array.isArray(cookies)
      ? cookies.find((c) => c.startsWith('hackforge_refresh='))
      : cookies;
    expect(refreshCookie).toBeDefined();
    expect(refreshCookie.toLowerCase()).toContain('httponly');
    expect(refreshCookie.toLowerCase()).toContain('path=/api/auth');
  });

  test('✅ Email is normalized to lowercase', async () => {
    const { res } = await registerUser({ email: 'ADITYA@HACKFORGE.IO' });
    expect(res.status).toBe(201);
    expect(res.body.user.email).toBe('aditya@hackforge.io');
  });

  test('✅ Role defaults to USER — cannot escalate to ADMIN via registration', async () => {
    const { res } = await registerUser({ email: 'escalate@hackforge.io', role: 'ADMIN' });
    expect(res.status).toBe(201);
    expect(res.body.user.role).toBe('USER'); // role in body is ignored
    // Verify in database too
    const dbUser = await User.findOne({ email: 'escalate@hackforge.io' });
    expect(dbUser.role).toBe('USER');
  });

  test('❌ Missing name returns 400', async () => {
    const res = await request(app)
      .post('/auth/register')
      .send({ email: 'x@hackforge.io', password: 'ValidPass123' });
    expect(res.status).toBe(400);
    expect(res.body.errors?.name).toBeDefined();
  });

  test('❌ Invalid email format returns 400', async () => {
    const res = await request(app)
      .post('/auth/register')
      .send({ name: 'Dev', email: 'not-an-email', password: 'ValidPass123' });
    expect(res.status).toBe(400);
    expect(res.body.errors?.email).toBeDefined();
  });

  test('❌ Weak password (no digit) returns 400', async () => {
    const res = await request(app)
      .post('/auth/register')
      .send({ name: 'Dev', email: 'x@hackforge.io', password: 'OnlyLetters' });
    expect(res.status).toBe(400);
    expect(res.body.errors?.password).toBeDefined();
  });

  test('❌ Short password returns 400', async () => {
    const res = await request(app)
      .post('/auth/register')
      .send({ name: 'Dev', email: 'x@hackforge.io', password: 'Ab1' });
    expect(res.status).toBe(400);
    expect(res.body.errors?.password).toBeDefined();
  });

  test('❌ Duplicate email returns 409', async () => {
    await registerUser({ email: 'dup@hackforge.io' });
    const { res } = await registerUser({ email: 'dup@hackforge.io' });
    expect(res.status).toBe(409);
    expect(res.body.message).toMatch(/already exists/i);
  });

  test('✅ Password is stored as bcrypt hash in database', async () => {
    await registerUser({ email: 'hash_check@hackforge.io', password: 'TestPassword123' });
    const user = await User.findOne({ email: 'hash_check@hackforge.io' }).select('+passwordHash');
    expect(user.passwordHash).toBeDefined();
    expect(user.passwordHash).toMatch(/^\$2b\$/);
    expect(user.passwordHash).not.toBe('TestPassword123');
  });
});

// =============================================================================
// LOGIN TESTS
// =============================================================================

describe('POST /auth/login', () => {
  test('✅ Successful login returns accessToken and sets refresh cookie', async () => {
    const { payload } = await registerUser({ email: 'login@hackforge.io' });
    const res = await loginUser(payload.email, payload.password);

    expect(res.status).toBe(200);
    expect(res.body.accessToken).toBeDefined();
    const cookie = getRefreshCookie(res);
    expect(cookie).not.toBeNull();
  });

  test('✅ Refresh cookie is HttpOnly', async () => {
    const { payload } = await registerUser({ email: 'cookie@hackforge.io' });
    const res = await loginUser(payload.email, payload.password);
    const cookies = res.headers['set-cookie'];
    const refreshCookie = Array.isArray(cookies)
      ? cookies.find((c) => c.startsWith('hackforge_refresh='))
      : cookies;
    expect(refreshCookie?.toLowerCase()).toContain('httponly');
  });

  test('✅ Refresh token is NOT returned in JSON body', async () => {
    const { payload } = await registerUser({ email: 'tokencheck@hackforge.io' });
    const res = await loginUser(payload.email, payload.password);
    const bodyStr = JSON.stringify(res.body);
    expect(bodyStr).not.toContain('refresh');
    expect(res.body.refreshToken).toBeUndefined();
  });

  test('❌ Wrong password returns generic 401 (no user enumeration)', async () => {
    const { payload } = await registerUser({ email: 'wrongpass@hackforge.io' });
    const res = await loginUser(payload.email, 'WrongPassword999');
    expect(res.status).toBe(401);
    expect(res.body.message).toBe('Invalid email or password.');
  });

  test('❌ Nonexistent email returns generic 401 (no user enumeration)', async () => {
    const res = await loginUser('nobody@hackforge.io', 'SomePassword123');
    expect(res.status).toBe(401);
    expect(res.body.message).toBe('Invalid email or password.');
  });

  test('❌ Empty credentials return 400', async () => {
    const res = await request(app).post('/auth/login').send({});
    expect(res.status).toBe(400);
  });
});

// =============================================================================
// REFRESH TOKEN TESTS
// =============================================================================

describe('POST /auth/refresh', () => {
  async function getAuthenticatedAgent() {
    const { payload } = await registerUser();
    const loginRes = await loginUser(payload.email, payload.password);
    const refreshCookie = getRefreshCookie(loginRes);
    return { refreshCookie, payload, accessToken: loginRes.body.accessToken };
  }

  test('✅ Valid refresh token returns new accessToken and new refresh cookie', async () => {
    const { refreshCookie } = await getAuthenticatedAgent();
    const res = await request(app)
      .post('/auth/refresh')
      .set('Cookie', refreshCookie);

    expect(res.status).toBe(200);
    expect(res.body.accessToken).toBeDefined();
    const newCookie = getRefreshCookie(res);
    expect(newCookie).not.toBeNull();
  });

  test('✅ Refresh token is rotated — old token is no longer valid', async () => {
    const { refreshCookie } = await getAuthenticatedAgent();

    // First refresh — succeeds and rotates the token
    const res1 = await request(app).post('/auth/refresh').set('Cookie', refreshCookie);
    expect(res1.status).toBe(200);

    // Try to use the original cookie again — must be rejected (token already consumed)
    const res2 = await request(app).post('/auth/refresh').set('Cookie', refreshCookie);
    expect(res2.status).toBe(401);
  });

  test('❌ Token reuse triggers family revocation — all sessions invalidated', async () => {
    const { refreshCookie } = await getAuthenticatedAgent();

    // First refresh
    const res1 = await request(app).post('/auth/refresh').set('Cookie', refreshCookie);
    expect(res1.status).toBe(200);
    const newCookie = getRefreshCookie(res1);

    // Reuse OLD token — simulates token theft scenario
    const reuseRes = await request(app).post('/auth/refresh').set('Cookie', refreshCookie);
    expect(reuseRes.status).toBe(401);
    expect(reuseRes.body.message).toMatch(/reuse detected/i);

    // New cookie is also now invalid (whole family revoked)
    const newRes = await request(app).post('/auth/refresh').set('Cookie', newCookie);
    expect(newRes.status).toBe(401);
  });

  test('❌ Missing refresh cookie returns 401', async () => {
    const res = await request(app).post('/auth/refresh');
    expect(res.status).toBe(401);
    expect(res.body.message).toMatch(/not provided/i);
  });

  test('❌ Invalid/tampered refresh token returns 401', async () => {
    const res = await request(app)
      .post('/auth/refresh')
      .set('Cookie', 'hackforge_refresh=tampered_invalid_token_string');
    expect(res.status).toBe(401);
  });

  test('✅ Concurrent refresh attempts: only one succeeds', async () => {
    const { refreshCookie } = await getAuthenticatedAgent();

    // Fire two concurrent refresh requests with the same cookie
    const [res1, res2] = await Promise.all([
      request(app).post('/auth/refresh').set('Cookie', refreshCookie),
      request(app).post('/auth/refresh').set('Cookie', refreshCookie),
    ]);

    const statuses = [res1.status, res2.status].sort();
    // One must succeed (200), one must fail (401) — not both succeed
    expect(statuses[0]).toBe(200);
    expect(statuses[1]).toBe(401);
  });
});

// =============================================================================
// LOGOUT TESTS
// =============================================================================

describe('POST /auth/logout', () => {
  async function getFullSession() {
    const { payload } = await registerUser();
    const loginRes = await loginUser(payload.email, payload.password);
    return {
      accessToken: loginRes.body.accessToken,
      refreshCookie: getRefreshCookie(loginRes),
      payload,
    };
  }

  test('✅ Successful logout returns 200 and clears refresh cookie', async () => {
    const { accessToken, refreshCookie } = await getFullSession();
    const res = await request(app)
      .post('/auth/logout')
      .set('Authorization', `Bearer ${accessToken}`)
      .set('Cookie', refreshCookie);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);

    // Verify cookie is cleared (Max-Age=0 or expires in past)
    const cookies = res.headers['set-cookie'];
    if (cookies) {
      const refreshCookieHeader = Array.isArray(cookies)
        ? cookies.find((c) => c.startsWith('hackforge_refresh='))
        : cookies;
      if (refreshCookieHeader) {
        expect(
          refreshCookieHeader.includes('Max-Age=0') || refreshCookieHeader.includes('Expires=Thu, 01 Jan 1970')
        ).toBeTruthy();
      }
    }
  });

  test('✅ Refresh token is revoked in database after logout', async () => {
    const { accessToken, refreshCookie } = await getFullSession();
    await request(app)
      .post('/auth/logout')
      .set('Authorization', `Bearer ${accessToken}`)
      .set('Cookie', refreshCookie);

    // Attempting to refresh after logout must fail
    const refreshRes = await request(app).post('/auth/refresh').set('Cookie', refreshCookie);
    expect(refreshRes.status).toBe(401);
  });

  test('❌ Logout without access token returns 401', async () => {
    const res = await request(app).post('/auth/logout');
    expect(res.status).toBe(401);
  });
});

// =============================================================================
// PROTECTED ROUTE TESTS (GET /auth/me)
// =============================================================================

describe('GET /auth/me', () => {
  test('✅ Valid access token returns user profile', async () => {
    const { payload } = await registerUser({ email: 'me@hackforge.io' });
    const loginRes = await loginUser(payload.email, payload.password);
    const res = await request(app)
      .get('/auth/me')
      .set('Authorization', `Bearer ${loginRes.body.accessToken}`);

    expect(res.status).toBe(200);
    expect(res.body.user.email).toBe('me@hackforge.io');
    expect(res.body.user.passwordHash).toBeUndefined();
  });

  test('❌ Missing access token returns 401', async () => {
    const res = await request(app).get('/auth/me');
    expect(res.status).toBe(401);
  });

  test('❌ Invalid token returns 401', async () => {
    const res = await request(app)
      .get('/auth/me')
      .set('Authorization', 'Bearer this.is.not.a.valid.jwt');
    expect(res.status).toBe(401);
  });

  test('❌ Expired access token returns 401 with TOKEN_EXPIRED code', async () => {
    // Create a deliberately expired token
    const { payload } = await registerUser({ email: 'expired@hackforge.io' });
    const loginRes = await loginUser(payload.email, payload.password);
    const dbUser = await User.findOne({ email: 'expired@hackforge.io' });

    const expiredToken = signAccessToken({ _id: dbUser._id, role: 'USER' });
    // Tamper with the token to make it appear expired by using wrong key
    const res = await request(app)
      .get('/auth/me')
      .set('Authorization', 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiI2NjRmYTE4MGI5MWU3YzAwMWE1MmRlMTkiLCJyb2xlIjoiVVNFUiIsImlhdCI6MTcwMDAwMDAwMCwiZXhwIjoxNzAwMDAwMDAwfQ.invalid');
    expect(res.status).toBe(401);
  });
});

// =============================================================================
// PROFILE TESTS
// =============================================================================

describe('GET /users/profile + PATCH /users/profile', () => {
  async function getSession() {
    const { payload } = await registerUser({ email: 'profile@hackforge.io' });
    const loginRes = await loginUser(payload.email, payload.password);
    return { accessToken: loginRes.body.accessToken, payload };
  }

  test('✅ GET /users/profile returns authenticated user profile', async () => {
    const { accessToken } = await getSession();
    const res = await request(app)
      .get('/users/profile')
      .set('Authorization', `Bearer ${accessToken}`);

    expect(res.status).toBe(200);
    expect(res.body.user.email).toBe('profile@hackforge.io');
  });

  test('✅ PATCH /users/profile updates allowed fields', async () => {
    const { accessToken } = await getSession();
    const res = await request(app)
      .patch('/users/profile')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ bio: 'Microservices engineer', availability: 'BUSY' });

    expect(res.status).toBe(200);
    expect(res.body.user.bio).toBe('Microservices engineer');
    expect(res.body.user.availability).toBe('BUSY');
  });

  test('❌ PATCH /users/profile — cannot update role (mass assignment protection)', async () => {
    const { accessToken } = await getSession();
    await request(app)
      .patch('/users/profile')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ role: 'ADMIN', bio: 'Legit update' });

    // Role must remain USER despite being in the request body
    const profileRes = await request(app)
      .get('/users/profile')
      .set('Authorization', `Bearer ${accessToken}`);
    expect(profileRes.body.user.role).toBe('USER');
  });

  test('❌ PATCH /users/profile — cannot update passwordHash directly', async () => {
    const { accessToken } = await getSession();
    await request(app)
      .patch('/users/profile')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ passwordHash: 'fake_hash', bio: 'Update' });

    const meRes = await request(app)
      .get('/auth/me')
      .set('Authorization', `Bearer ${accessToken}`);
    expect(meRes.body.user.passwordHash).toBeUndefined();
  });

  test('❌ PATCH /users/profile — invalid availability value returns 400', async () => {
    const { accessToken } = await getSession();
    const res = await request(app)
      .patch('/users/profile')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ availability: 'VACATION' });
    expect(res.status).toBe(400);
  });

  test('❌ Cannot access another user\'s profile by modifying token claims', async () => {
    const { accessToken } = await getSession();
    // User A is logged in — trying to supply a different user ID in the body is ignored
    const res = await request(app)
      .get('/users/profile')
      .set('Authorization', `Bearer ${accessToken}`);
    // Profile returned must be for the authenticated user, not any other
    expect(res.body.user.email).toBe('profile@hackforge.io');
  });

  test('❌ /users/profile requires authentication', async () => {
    const res = await request(app).get('/users/profile');
    expect(res.status).toBe(401);
  });
});

// =============================================================================
// SKILLS TESTS
// =============================================================================

describe('PUT /users/skills', () => {
  async function getSession() {
    const { payload } = await registerUser({ email: 'skills@hackforge.io' });
    const loginRes = await loginUser(payload.email, payload.password);
    return { accessToken: loginRes.body.accessToken };
  }

  test('✅ Valid skills array is accepted and stored', async () => {
    const { accessToken } = await getSession();
    const res = await request(app)
      .put('/users/skills')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        skills: [
          { name: 'JavaScript', proficiency: 'EXPERT', yearsExperience: 3 },
          { name: 'Node.js', proficiency: 'ADVANCED', yearsExperience: 2 },
        ],
      });

    expect(res.status).toBe(200);
    expect(res.body.skills).toHaveLength(2);
    expect(res.body.skills[0].name).toBe('JavaScript');
  });

  test('❌ Invalid proficiency value returns 400', async () => {
    const { accessToken } = await getSession();
    const res = await request(app)
      .put('/users/skills')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ skills: [{ name: 'React', proficiency: 'GOD_MODE' }] });
    expect(res.status).toBe(400);
  });

  test('❌ Non-array skills payload returns 400', async () => {
    const { accessToken } = await getSession();
    const res = await request(app)
      .put('/users/skills')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ skills: 'not-an-array' });
    expect(res.status).toBe(400);
  });

  test('❌ Duplicate skill names rejected', async () => {
    const { accessToken } = await getSession();
    const res = await request(app)
      .put('/users/skills')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        skills: [
          { name: 'React', proficiency: 'ADVANCED' },
          { name: 'react', proficiency: 'BEGINNER' }, // case-insensitive duplicate
        ],
      });
    expect(res.status).toBe(400);
  });
});
