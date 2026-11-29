import User from '../models/User.js';
import { validateProfileUpdate, validateSkills } from '../utils/validation.js';

// Fields that users MUST NOT be able to update via the profile API.
// Mass assignment protection: even if someone sends these in the request body,
// they are stripped before the update reaches the database.
const FORBIDDEN_FIELDS = [
  'role',
  'passwordHash',
  'email',
  'isActive',
  '_id',
  '__v',
  'createdAt',
  'updatedAt',
];

// ─── GET /users/profile ───────────────────────────────────────────────────────

/**
 * Return the authenticated user's full profile.
 * User identity comes exclusively from the verified JWT (req.user.sub),
 * never from client-supplied headers or query parameters.
 */
export async function getProfile(req, res, next) {
  try {
    const user = await User.findById(req.user.sub);
    if (!user || !user.isActive) {
      return res.status(404).json({ success: false, message: 'User profile not found.' });
    }

    return res.status(200).json({
      success: true,
      user: user.toSafeObject(),
    });
  } catch (err) {
    next(err);
  }
}

// ─── PATCH /users/profile ─────────────────────────────────────────────────────

/**
 * Update the authenticated user's profile fields.
 *
 * Security:
 *  - User ID always comes from req.user.sub (verified JWT), never from req.body or req.params.
 *  - Forbidden fields (role, passwordHash, email, etc.) are stripped before update.
 *  - Mongoose validation runs on the update payload via runValidators: true.
 */
export async function updateProfile(req, res, next) {
  try {
    // 1. Validate incoming body
    const errors = validateProfileUpdate(req.body);
    if (errors) {
      return res.status(400).json({ success: false, message: 'Validation failed.', errors });
    }

    // 2. Strip forbidden fields (mass assignment protection)
    const updateData = { ...req.body };
    for (const field of FORBIDDEN_FIELDS) {
      delete updateData[field];
    }

    // 3. Synchronize legacy field aliases
    if (updateData.githubProfileUrl !== undefined) {
      updateData.github = updateData.githubProfileUrl;
    }
    if (updateData.linkedinProfileUrl !== undefined) {
      updateData.linkedin = updateData.linkedinProfileUrl;
    }

    // Normalize skills if array provided (support strings or objects)
    if (Array.isArray(updateData.skills)) {
      updateData.skills = updateData.skills
        .map((s) => {
          if (typeof s === 'string') {
            return { name: s.trim(), proficiency: 'INTERMEDIATE', yearsExperience: 1 };
          }
          if (typeof s === 'object' && s !== null && s.name) {
            return {
              name: s.name.trim(),
              proficiency: (s.proficiency || 'INTERMEDIATE').toUpperCase(),
              yearsExperience: s.yearsExperience ?? s.yearsOfExperience ?? 1,
            };
          }
          return null;
        })
        .filter((s) => s && s.name.length > 0);
    }

    // 4. Find and update — user ID from verified JWT only
    const user = await User.findByIdAndUpdate(
      req.user.sub,
      { $set: updateData },
      { new: true, runValidators: true }
    );

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    // Non-blocking cache invalidation on Matching Service
    fetch(`${process.env.MATCHING_SERVICE_URL || 'http://localhost:5004'}/matching/cache/invalidate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: req.headers.authorization || '',
      },
      body: JSON.stringify({ userId: req.user.sub }),
      signal: AbortSignal.timeout(1000),
    }).catch(() => {});

    return res.status(200).json({
      success: true,
      message: 'Profile updated successfully.',
      user: user.toSafeObject(),
    });
  } catch (err) {
    if (err.name === 'ValidationError') {
      return res.status(400).json({
        success: false,
        message: 'Validation failed.',
        errors: Object.fromEntries(
          Object.entries(err.errors).map(([k, v]) => [k, v.message])
        ),
      });
    }
    next(err);
  }
}

// ─── PUT /users/skills ────────────────────────────────────────────────────────

/**
 * Replace the authenticated user's entire skill list.
 *
 * Uses PUT semantics: the supplied array completely replaces the existing skills array.
 * This simplifies the client — it always sends the full desired skill set.
 * Mongoose's duplicate-skill validator runs on the entire incoming array.
 */
export async function updateSkills(req, res, next) {
  try {
    const { skills } = req.body;

    // 1. Validate skills array
    const errors = validateSkills(skills);
    if (errors) {
      return res.status(400).json({ success: false, message: 'Invalid skills data.', errors });
    }

    // 2. Normalize proficiency to uppercase
    const normalizedSkills = skills.map((s) => ({
      name: s.name.trim(),
      proficiency: (s.proficiency || '').toUpperCase(),
      yearsExperience: s.yearsExperience ?? s.yearsOfExperience ?? 0,
    }));

    // 3. Update — user ID from verified JWT
    const user = await User.findByIdAndUpdate(
      req.user.sub,
      { $set: { skills: normalizedSkills } },
      { new: true, runValidators: true }
    );

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    // Non-blocking cache invalidation on Matching Service
    fetch(`${process.env.MATCHING_SERVICE_URL || 'http://localhost:5004'}/matching/cache/invalidate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: req.headers.authorization || '',
      },
      body: JSON.stringify({ userId: req.user.sub }),
      signal: AbortSignal.timeout(1000),
    }).catch(() => {});

    return res.status(200).json({
      success: true,
      message: 'Skills updated successfully.',
      skills: user.skills,
    });
  } catch (err) {
    if (err.name === 'ValidationError') {
      return res.status(400).json({
        success: false,
        message: 'Validation failed.',
        errors: Object.fromEntries(
          Object.entries(err.errors).map(([k, v]) => [k, v.message])
        ),
      });
    }
    next(err);
  }
}

// ─── Safe Public Profile Projection (for Matching & Discovery) ─────────────────

function toPublicProfile(user) {
  return {
    id: (user._id || user.id).toString(),
    name: user.name,
    role: user.role || 'USER',
    isMentor: user.role === 'MENTOR',
    avatar: user.avatar || '',
    bio: user.bio || '',
    experience: user.experience || '',
    skills: user.skills || [],
    interests: user.interests || [],
    preferredDomains: user.preferredDomains?.length ? user.preferredDomains : user.interests || [],
    availability: user.availability || 'AVAILABLE',
    github: user.github || user.githubProfileUrl || '',
    githubProfileUrl: user.githubProfileUrl || user.github || '',
  };
}

// ─── GET /users ───────────────────────────────────────────────────────────────

/**
 * List active developers with safe public profile fields only (no email/passwordHash).
 * Used by Matching Service and authenticated discovery.
 */
export async function listDevelopers(req, res, next) {
  try {
    const page = Math.max(1, parseInt(req.query.page || '1', 10));
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit || '50', 10)));
    const skip = (page - 1) * limit;

    const filter = { isActive: true };

    if (req.query.availability) {
      filter.availability = req.query.availability.toUpperCase();
    }
    if (req.query.role && req.query.role.toUpperCase() !== 'ALL') {
      filter.role = req.query.role.toUpperCase();
    } else if (!req.query.role) {
      // Role separation: default developer discovery strictly excludes MENTOR and ADMIN accounts
      filter.role = 'USER';
    }
    if (req.query.experience) {
      filter.experience = new RegExp(req.query.experience.trim(), 'i');
    }
    if (req.query.skill) {
      filter['skills.name'] = { $regex: new RegExp(`^${req.query.skill.trim()}$`, 'i') };
    }
    if (req.query.search) {
      const s = req.query.search.trim().replace(/[-[\]{}()*+?.,\\^$|#\s]/g, '\\$&');
      const searchRegex = new RegExp(s, 'i');
      filter.$or = [
        { name: searchRegex },
        { bio: searchRegex },
        { 'skills.name': searchRegex },
        { preferredDomains: searchRegex },
      ];
    }

    const [users, total] = await Promise.all([
      User.find(filter)
        .select('name role avatar bio experience skills interests preferredDomains availability github githubProfileUrl')
        .sort({ updatedAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      User.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 1,
      count: users.length,
      developers: users.map(toPublicProfile),
    });
  } catch (err) {
    next(err);
  }
}

// ─── GET /users/:id ───────────────────────────────────────────────────────────

/**
 * Get a single developer's safe public profile by ID (excludes private PII like email).
 */
export async function getDeveloperById(req, res, next) {
  try {
    const { id } = req.params;
    if (!id || !id.match(/^[0-9a-fA-F]{24}$/)) {
      return next();
    }

    const user = await User.findOne({ _id: id, isActive: true })
      .select('name role avatar bio experience skills interests preferredDomains availability github githubProfileUrl')
      .lean();

    if (!user) {
      return res.status(404).json({ success: false, message: 'Developer not found.' });
    }

    return res.status(200).json({
      success: true,
      developer: toPublicProfile(user),
    });
  } catch (err) {
    next(err);
  }
}
