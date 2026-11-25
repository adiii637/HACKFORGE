import { Router } from 'express';
import { register, login, refresh, logout, getMe } from '../controllers/auth.controller.js';
import { authenticate } from '../middleware/authenticate.js';
import { rateLimiter } from '../utils/rateLimiter.js';

const router = Router();

// Rate limit: auth endpoints are the primary brute-force target
const authRateLimit = rateLimiter(20, 15 * 60 * 1000); // 20 attempts per 15 minutes

// ─── Public Endpoints ─────────────────────────────────────────────────────────
// These do NOT require a JWT. Anyone can call them.

// POST /auth/register
router.post('/register', authRateLimit, register);

// POST /auth/login
router.post('/login', authRateLimit, login);

// POST /auth/refresh — reads HttpOnly cookie, no Authorization header needed
router.post('/refresh', refresh);

// ─── Protected Endpoints ──────────────────────────────────────────────────────
// These REQUIRE a valid Bearer JWT in the Authorization header.

// POST /auth/logout
router.post('/logout', authenticate, logout);

// GET /auth/me
router.get('/me', authenticate, getMe);

export default router;
