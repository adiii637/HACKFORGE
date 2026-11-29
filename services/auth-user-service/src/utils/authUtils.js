import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { config } from '../config/env.js';

// ─── Password Utilities ───────────────────────────────────────────────────────

/**
 * Hash a plain-text password using bcrypt.
 * We use bcrypt instead of encryption because:
 *   1. bcrypt is a one-way function — there is no reverse operation.
 *   2. bcrypt embeds a random salt in the hash output automatically.
 *   3. Its work factor (rounds) can be increased over time as hardware improves.
 *   4. Even if the database is fully compromised, passwords cannot be recovered.
 */
export async function hashPassword(password) {
  return bcrypt.hash(password, config.bcryptSaltRounds);
}

/**
 * Compare a candidate plain-text password with a stored bcrypt hash.
 * bcrypt.compare() internally extracts the salt from the stored hash
 * so there is no need to store the salt separately.
 */
export async function comparePassword(candidatePassword, storedHash) {
  return bcrypt.compare(candidatePassword, storedHash);
}

// ─── JWT Utilities ────────────────────────────────────────────────────────────

/**
 * Sign a short-lived JWT access token for the given user.
 * The token payload contains:
 *   sub   – subject: the user's MongoDB ObjectId as a string
 *   role  – USER or ADMIN, used for RBAC authorization checks
 *   iat   – issued-at timestamp (added automatically by jsonwebtoken)
 *   exp   – expiry timestamp (derived from expiresIn)
 *   iss   – issuer: identifies which service issued this token
 *   aud   – audience: identifies which services should accept this token
 */
export function signAccessToken(user) {
  const payload = {
    sub: user._id.toString(),
    role: user.role,
    name: user.name,
  };

  return jwt.sign(payload, config.jwtAccessSecret, {
    expiresIn: config.jwtAccessExpiresIn,
    issuer: config.jwtIssuer,
    audience: config.jwtAudience,
  });
}

/**
 * Verify and decode a JWT access token.
 * Throws if the token is invalid, expired, wrong issuer, or wrong audience.
 */
export function verifyAccessToken(token) {
  return jwt.verify(token, config.jwtAccessSecret, {
    issuer: config.jwtIssuer,
    audience: config.jwtAudience,
  });
}

// ─── Refresh Token Utilities ──────────────────────────────────────────────────

/**
 * Generate a cryptographically secure random refresh token.
 * Uses Node.js built-in crypto.randomBytes — no additional packages required.
 * Returns 64 random bytes as a hex string (128 characters).
 */
export function generateRefreshToken() {
  return crypto.randomBytes(64).toString('hex');
}

/**
 * Generate a new token family ID (used for reuse-detection grouping).
 * When refresh token reuse is detected, all tokens in the same family are revoked.
 */
export function generateTokenFamily() {
  return crypto.randomUUID();
}

/**
 * Hash the raw refresh token using SHA-256.
 * We NEVER store the raw token in MongoDB — only this hash.
 * If the database is compromised, the attacker gets hashes, not usable tokens.
 * SHA-256 is appropriate here because refresh tokens are already 64 random bytes
 * (high entropy), unlike passwords which need bcrypt's slow hash + salting.
 */
export function hashRefreshToken(rawToken) {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
}

/**
 * Calculate the absolute expiry Date for a new refresh session.
 */
export function getRefreshTokenExpiry() {
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + config.refreshTokenExpiryDays);
  return expiresAt;
}

/**
 * Build the HttpOnly cookie options for the refresh token.
 * httpOnly: true  — JavaScript (including XSS attacks) cannot read this cookie.
 * secure: true    — Cookie is only sent over HTTPS in production.
 * sameSite: Lax/Strict — Mitigates CSRF attacks.
 * path            — Cookie is only sent for /api/auth routes, limiting exposure.
 */
export function getRefreshCookieOptions() {
  return {
    httpOnly: true,
    secure: config.cookieSecure,
    sameSite: config.cookieSameSite,
    path: config.cookiePath,
    maxAge: config.refreshTokenExpiryDays * 24 * 60 * 60 * 1000, // milliseconds
  };
}

/**
 * Build cookie clearing options (for logout).
 */
export function getClearCookieOptions() {
  return {
    httpOnly: true,
    secure: config.cookieSecure,
    sameSite: config.cookieSameSite,
    path: config.cookiePath,
  };
}
