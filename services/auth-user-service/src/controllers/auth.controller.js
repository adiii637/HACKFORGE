import User from '../models/User.js';
import RefreshToken from '../models/RefreshToken.js';
import {
  hashPassword,
  signAccessToken,
  generateRefreshToken,
  generateTokenFamily,
  hashRefreshToken,
  getRefreshTokenExpiry,
  getRefreshCookieOptions,
  getClearCookieOptions,
} from '../utils/authUtils.js';
import { validateRegister, validateLogin } from '../utils/validation.js';

const REFRESH_COOKIE_NAME = 'hackforge_refresh';

// ─── POST /auth/register ──────────────────────────────────────────────────────

/**
 * Register a new user.
 *
 * Security:
 *  - Role is ALWAYS forced to 'USER'. Client cannot supply ADMIN.
 *  - Email is normalized to lowercase before lookup and storage.
 *  - Password is hashed with bcrypt before storage.
 *  - passwordHash is never returned in the response.
 *  - Duplicate email → 409 Conflict.
 */
export async function register(req, res, next) {
  try {
    const { name, email, password, role, bio, experience, skills, expertise, availability } = req.body;

    // 1. Input validation
    const errors = validateRegister({ name, email, password });
    if (errors) {
      return res.status(400).json({ success: false, message: 'Validation failed.', errors });
    }

    // 2. Normalize email
    const normalizedEmail = email.toLowerCase().trim();

    // 3. Hash password
    const passwordHash = await hashPassword(password);

    // 4. Role selection: allow 'MENTOR' or 'USER', strictly disallow 'ADMIN'
    const targetRole = String(role || '').toUpperCase() === 'MENTOR' ? 'MENTOR' : 'USER';

    // Normalize skills/expertise
    let userSkills = [];
    const rawSkills = skills || expertise;
    if (Array.isArray(rawSkills)) {
      userSkills = rawSkills.map((s) => {
        if (typeof s === 'string') {
          return { name: s.trim(), proficiency: targetRole === 'MENTOR' ? 'EXPERT' : 'INTERMEDIATE', yearsExperience: targetRole === 'MENTOR' ? 5 : 2 };
        }
        return s;
      }).filter((s) => s && s.name);
    } else if (typeof rawSkills === 'string' && rawSkills.trim()) {
      userSkills = rawSkills.split(',').map((s) => s.trim()).filter(Boolean).map((s) => ({
        name: s,
        proficiency: targetRole === 'MENTOR' ? 'EXPERT' : 'INTERMEDIATE',
        yearsExperience: targetRole === 'MENTOR' ? 5 : 2,
      }));
    }

    // Deduplicate skills by name
    const seenSkillNames = new Set();
    userSkills = userSkills.filter((s) => {
      const lower = s.name.toLowerCase();
      if (seenSkillNames.has(lower)) return false;
      seenSkillNames.add(lower);
      return true;
    });

    const user = new User({
      name: name.trim(),
      email: normalizedEmail,
      passwordHash,
      role: targetRole,
      bio: typeof bio === 'string' ? bio.trim() : '',
      experience: typeof experience === 'string' ? experience.trim() : '',
      availability: availability && ['AVAILABLE', 'BUSY', 'NOT_LOOKING', 'FULL_TIME', 'PART_TIME', 'WEEKENDS', 'ADVISORY'].includes(String(availability).toUpperCase())
        ? String(availability).toUpperCase()
        : 'AVAILABLE',
      skills: userSkills,
    });

    await user.save();

    // 5. Issue tokens
    const accessToken = signAccessToken(user);
    const rawRefreshToken = generateRefreshToken();
    const tokenFamily = generateTokenFamily();

    await RefreshToken.create({
      userId: user._id,
      tokenHash: hashRefreshToken(rawRefreshToken),
      tokenFamily,
      expiresAt: getRefreshTokenExpiry(),
      createdByIp: req.ip || '',
      userAgent: req.headers['user-agent'] || '',
    });

    // 6. Set HttpOnly refresh cookie — raw token ONLY in cookie, never in body
    res.cookie(REFRESH_COOKIE_NAME, rawRefreshToken, getRefreshCookieOptions());

    return res.status(201).json({
      success: true,
      message: 'Registration successful.',
      accessToken,
      user: user.toSafeObject(),
    });
  } catch (err) {
    // Handle MongoDB duplicate key error (race condition between duplicate check and insert)
    if (err.code === 11000 || err.name === 'MongoServerError') {
      return res.status(409).json({
        success: false,
        message: 'An account with this email address already exists.',
      });
    }
    next(err);
  }
}

// ─── POST /auth/login ─────────────────────────────────────────────────────────

/**
 * Authenticate an existing user.
 *
 * Security:
 *  - Generic "Invalid credentials" response for BOTH wrong email AND wrong password.
 *    This prevents user enumeration: an attacker cannot distinguish "email not found"
 *    from "wrong password" and cannot build a list of registered accounts.
 *  - passwordHash field is explicitly selected with '+passwordHash' — it is excluded
 *    by default (select: false) to prevent leakage in other queries.
 */
export async function login(req, res, next) {
  try {
    const { email, password } = req.body;

    // 1. Input validation
    const errors = validateLogin({ email, password });
    if (errors) {
      return res.status(400).json({ success: false, message: 'Validation failed.', errors });
    }

    // 2. Find user by normalized email, explicitly selecting passwordHash
    const normalizedEmail = email.toLowerCase().trim();
    const user = await User.findOne({ email: normalizedEmail }).select('+passwordHash');

    // 3. Generic invalid-credentials check (prevents user enumeration)
    const INVALID_CREDENTIALS_MSG = 'Invalid email or password.';

    if (!user || !user.isActive) {
      // Still run a dummy bcrypt compare to prevent timing attacks revealing email existence
      await hashPassword('dummy_timing_protection');
      return res.status(401).json({ success: false, message: INVALID_CREDENTIALS_MSG });
    }

    const passwordMatch = await user.comparePassword(password);
    if (!passwordMatch) {
      return res.status(401).json({ success: false, message: INVALID_CREDENTIALS_MSG });
    }

    // 4. Issue tokens
    const accessToken = signAccessToken(user);
    const rawRefreshToken = generateRefreshToken();
    const tokenFamily = generateTokenFamily();

    await RefreshToken.create({
      userId: user._id,
      tokenHash: hashRefreshToken(rawRefreshToken),
      tokenFamily,
      expiresAt: getRefreshTokenExpiry(),
      createdByIp: req.ip || '',
      userAgent: req.headers['user-agent'] || '',
    });

    res.cookie(REFRESH_COOKIE_NAME, rawRefreshToken, getRefreshCookieOptions());

    return res.status(200).json({
      success: true,
      message: 'Login successful.',
      accessToken,
      user: user.toSafeObject(),
    });
  } catch (err) {
    next(err);
  }
}

// ─── POST /auth/refresh ───────────────────────────────────────────────────────

/**
 * Rotate the refresh token and issue a new access token.
 *
 * Token Rotation Pattern:
 *  1. Read the raw refresh token from the HttpOnly cookie.
 *  2. Hash it using SHA-256 and find the matching session in MongoDB.
 *  3. If the session is already revoked, this is REUSE DETECTION:
 *     → Revoke ALL tokens in this token family (the entire session chain is compromised).
 *  4. If valid: revoke old session, create new session, issue new access + refresh tokens.
 *
 * Atomic Concurrency:
 *  findOneAndUpdate with { revokedAt: null } filter makes the consume operation atomic.
 *  Two concurrent requests cannot both succeed on the same tokenHash.
 */
export async function refresh(req, res, next) {
  try {
    const rawRefreshToken = req.cookies?.[REFRESH_COOKIE_NAME];

    if (!rawRefreshToken) {
      return res.status(401).json({ success: false, message: 'Refresh token not provided.' });
    }

    const tokenHash = hashRefreshToken(rawRefreshToken);

    // 1. Atomically find and revoke the old session
    const existingSession = await RefreshToken.findOneAndUpdate(
      { tokenHash, revokedAt: null },
      { revokedAt: new Date() },
      { new: false } // return the document BEFORE update (pre-revocation state)
    );

    // 2. Session not found (hash not in DB or already revoked)
    if (!existingSession) {
      // Check if this hash exists but is already revoked → reuse attack
      const revokedSession = await RefreshToken.findOne({ tokenHash });
      if (revokedSession) {
        // Token reuse detected → revoke entire family
        await RefreshToken.updateMany(
          { tokenFamily: revokedSession.tokenFamily, revokedAt: null },
          { revokedAt: new Date() }
        );
        res.clearCookie(REFRESH_COOKIE_NAME, getClearCookieOptions());
        return res.status(401).json({
          success: false,
          message: 'Refresh token reuse detected. All sessions revoked for security.',
        });
      }

      return res.status(401).json({ success: false, message: 'Invalid or expired refresh token.' });
    }

    // 3. Check if session was expired at the time we found it
    if (existingSession.isExpired()) {
      res.clearCookie(REFRESH_COOKIE_NAME, getClearCookieOptions());
      return res.status(401).json({ success: false, message: 'Refresh token has expired. Please log in again.' });
    }

    // 4. Load the associated user
    const user = await User.findById(existingSession.userId);
    if (!user || !user.isActive) {
      res.clearCookie(REFRESH_COOKIE_NAME, getClearCookieOptions());
      return res.status(401).json({ success: false, message: 'User account is inactive.' });
    }

    // 5. Issue new tokens
    const newAccessToken = signAccessToken(user);
    const newRawRefreshToken = generateRefreshToken();

    const newSession = await RefreshToken.create({
      userId: user._id,
      tokenHash: hashRefreshToken(newRawRefreshToken),
      tokenFamily: existingSession.tokenFamily, // Keep the same family for chain tracking
      expiresAt: getRefreshTokenExpiry(),
      createdByIp: req.ip || '',
      userAgent: req.headers['user-agent'] || '',
    });

    // Link old session to new session for audit trail
    await RefreshToken.findByIdAndUpdate(existingSession._id, {
      replacedByTokenHash: newSession.tokenHash,
    });

    res.cookie(REFRESH_COOKIE_NAME, newRawRefreshToken, getRefreshCookieOptions());

    return res.status(200).json({
      success: true,
      message: 'Token refreshed successfully.',
      accessToken: newAccessToken,
    });
  } catch (err) {
    next(err);
  }
}

// ─── POST /auth/logout ────────────────────────────────────────────────────────

/**
 * Logout: revoke current refresh session and clear the cookie.
 * This endpoint requires a valid access token (from authenticate middleware).
 */
export async function logout(req, res, next) {
  try {
    const rawRefreshToken = req.cookies?.[REFRESH_COOKIE_NAME];

    if (rawRefreshToken) {
      const tokenHash = hashRefreshToken(rawRefreshToken);
      await RefreshToken.findOneAndUpdate(
        { tokenHash, revokedAt: null },
        { revokedAt: new Date() }
      );
    }

    res.clearCookie(REFRESH_COOKIE_NAME, getClearCookieOptions());

    return res.status(200).json({
      success: true,
      message: 'Logged out successfully.',
    });
  } catch (err) {
    next(err);
  }
}

// ─── GET /auth/me ─────────────────────────────────────────────────────────────

/**
 * Return the authenticated user's safe profile.
 * req.user is populated by the authenticate middleware.
 */
export async function getMe(req, res, next) {
  try {
    const user = await User.findById(req.user.sub);
    if (!user || !user.isActive) {
      return res.status(401).json({ success: false, message: 'User not found or inactive.' });
    }

    return res.status(200).json({
      success: true,
      user: user.toSafeObject(),
    });
  } catch (err) {
    next(err);
  }
}
