import { config } from '../config/env.js';
import {
  getCache,
  setCache,
  deleteCacheByPattern,
  isRedisAvailable,
} from '../config/redis.js';
import {
  fetchMyProfile,
  fetchDeveloperById,
  fetchDevelopers,
  fetchRecruitingTeams,
  fetchTeamById,
  fetchHackathonById,
  fetchGitHubEvidence,
  fetchMentors,
} from '../services/externalApi.js';
import { publishEvent } from '../config/kafka.js';
import {
  calculateCompatibility,
  calculateMentorCompatibility,
} from '../services/matchingEngine.js';
import MentorRequest from '../models/MentorRequest.js';

/**
 * GET /matching/teams/recommended
 * Developer journey: discover recruiting teams sorted by compatibility score.
 */
export async function getRecommendedTeams(req, res, next) {
  try {
    const userId = req.user.id;
    const page = Math.max(1, parseInt(req.query.page || '1', 10));
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit || '10', 10)));
    const hackathonId = req.query.hackathonId || null;
    const refresh = req.query.refresh === 'true';

    const cacheKey = `matching:dev:${userId}:teams:h:${hackathonId || 'all'}:p:${page}:l:${limit}`;

    if (!refresh) {
      const cached = await getCache(cacheKey);
      if (cached) {
        return res.status(200).json({
          ...cached,
          cacheHit: true,
          redisAvailable: isRedisAvailable(),
        });
      }
    }

    const [developer, teams, githubEvidence] = await Promise.all([
      fetchMyProfile(req.authHeader),
      fetchRecruitingTeams({ hackathonId, limit: 50 }),
      fetchGitHubEvidence(userId),
    ]);

    developer.githubEvidence = githubEvidence;

    // Filter out teams where user is already a member or team is full/closed
    const eligibleTeams = teams.filter((team) => {
      if (team.status !== 'RECRUITING' || (team.vacancies !== undefined && team.vacancies <= 0)) {
        return false;
      }
      const isMember = Array.isArray(team.members) && team.members.some((m) => m.userId === userId);
      return !isMember;
    });

    // Optional hackathon enrichment
    const hackathonIds = [...new Set(eligibleTeams.map((t) => t.hackathonId).filter(Boolean))];
    const hackathonMap = new Map();
    await Promise.all(
      hackathonIds.map(async (hId) => {
        const h = await fetchHackathonById(hId);
        if (h) hackathonMap.set(hId, h);
      })
    );

    const scoredTeams = eligibleTeams.map((team) => {
      const hackathon = hackathonMap.get(team.hackathonId) || null;
      const compatibility = calculateCompatibility(developer, team, hackathon);

      return {
        team: {
          id: team._id || team.id,
          name: team.name,
          description: team.description,
          hackathonId: team.hackathonId,
          requiredSkills: team.requiredSkills,
          maximumMembers: team.maximumMembers,
          vacancies: team.vacancies,
          status: team.status,
          memberCount: Array.isArray(team.members) ? team.members.length : 1,
        },
        ...compatibility,
      };
    });

    scoredTeams.sort((a, b) => b.matchScore - a.matchScore);

    const total = scoredTeams.length;
    const totalPages = Math.ceil(total / limit) || 1;
    const startIndex = (page - 1) * limit;
    const paginatedTeams = scoredTeams.slice(startIndex, startIndex + limit);

    const payload = {
      success: true,
      page,
      limit,
      total,
      totalPages,
      count: paginatedTeams.length,
      weights: config.weights,
      teams: paginatedTeams,
      matches: paginatedTeams,
      recommendations: paginatedTeams,
    };

    await setCache(cacheKey, payload, config.redis.recommendationsTtl);

    return res.status(200).json({
      ...payload,
      cacheHit: false,
      redisAvailable: isRedisAvailable(),
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /matching/teams/:teamId/compatibility
 * Developer journey: evaluate compatibility with a specific team.
 */
export async function getTeamCompatibility(req, res, next) {
  try {
    const userId = req.user.id;
    const { teamId } = req.params;
    const refresh = req.query.refresh === 'true';

    const cacheKey = `matching:compat:user:${userId}:team:${teamId}`;

    if (!refresh) {
      const cached = await getCache(cacheKey);
      if (cached) {
        return res.status(200).json({
          ...cached,
          cacheHit: true,
          redisAvailable: isRedisAvailable(),
        });
      }
    }

    const [developer, team, githubEvidence] = await Promise.all([
      fetchMyProfile(req.authHeader),
      fetchTeamById(teamId),
      fetchGitHubEvidence(userId),
    ]);

    if (!team) {
      return res.status(404).json({
        success: false,
        message: 'Team not found',
      });
    }

    developer.githubEvidence = githubEvidence;

    const hackathon = await fetchHackathonById(team.hackathonId);
    const compatibility = calculateCompatibility(developer, team, hackathon);

    const payload = {
      success: true,
      teamId: team._id || team.id,
      teamName: team.name,
      teamStatus: {
        requiredSkills: team.requiredSkills,
        vacancies: team.vacancies,
        status: team.status,
      },
      weights: config.weights,
      ...compatibility,
    };

    await setCache(cacheKey, payload, config.redis.compatibilityTtl);

    return res.status(200).json({
      ...payload,
      cacheHit: false,
      redisAvailable: isRedisAvailable(),
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /matching/teams/:teamId/developers
 * Team Leader journey: discover suitable developers for their team.
 */
export async function getRecommendedDevelopers(req, res, next) {
  try {
    const requesterId = req.user.id;
    const { teamId } = req.params;
    const page = Math.max(1, parseInt(req.query.page || '1', 10));
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit || '10', 10)));
    const refresh = req.query.refresh === 'true';

    const team = await fetchTeamById(teamId);
    if (!team) {
      return res.status(404).json({
        success: false,
        message: 'Team not found',
      });
    }

    if (team.leaderId !== requesterId && req.user.role !== 'ADMIN') {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: Only the team leader can view developer recommendations for this team.',
      });
    }

    const cacheKey = `matching:team:${teamId}:devs:p:${page}:l:${limit}`;

    if (!refresh) {
      const cached = await getCache(cacheKey);
      if (cached) {
        return res.status(200).json({
          ...cached,
          cacheHit: true,
          redisAvailable: isRedisAvailable(),
        });
      }
    }

    const [developers, hackathon] = await Promise.all([
      fetchDevelopers(req.authHeader, { limit: 100 }),
      fetchHackathonById(team.hackathonId),
    ]);

    const memberIds = new Set((team.members || []).map((m) => m.userId));
    const candidates = developers.filter(
      (dev) => !memberIds.has(dev.id) && dev.availability !== 'NOT_LOOKING'
    );

    // Fetch GitHub evidence in parallel
    const candidatesWithEvidence = await Promise.all(
      candidates.map(async (dev) => {
        const gh = await fetchGitHubEvidence(dev.id || dev._id);
        return { ...dev, githubEvidence: gh };
      })
    );

    const scoredCandidates = candidatesWithEvidence.map((dev) => {
      const compatibility = calculateCompatibility(dev, team, hackathon);
      return {
        developer: {
          id: dev.id || dev._id,
          name: dev.name,
          email: dev.email,
          skills: dev.skills,
          experience: dev.experience,
          availability: dev.availability,
          interests: dev.interests,
          preferredDomains: dev.preferredDomains,
        },
        ...compatibility,
      };
    });

    scoredCandidates.sort((a, b) => b.matchScore - a.matchScore);

    const total = scoredCandidates.length;
    const totalPages = Math.ceil(total / limit) || 1;
    const startIndex = (page - 1) * limit;
    const paginatedDevs = scoredCandidates.slice(startIndex, startIndex + limit);

    const payload = {
      success: true,
      teamId: team._id || team.id,
      teamName: team.name,
      page,
      limit,
      total,
      totalPages,
      count: paginatedDevs.length,
      weights: config.weights,
      developers: paginatedDevs,
      matches: paginatedDevs,
      recommendations: paginatedDevs,
    };

    await setCache(cacheKey, payload, config.redis.recommendationsTtl);

    return res.status(200).json({
      ...payload,
      cacheHit: false,
      redisAvailable: isRedisAvailable(),
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /matching/developers/:userId/compatibility?teamId=<teamId>
 * Team Leader journey: evaluate compatibility between a specific developer and leader's team.
 */
export async function getDeveloperCompatibility(req, res, next) {
  try {
    const requesterId = req.user.id;
    const { userId: targetUserId } = req.params;
    const { teamId } = req.query;
    const refresh = req.query.refresh === 'true';

    if (!teamId) {
      return res.status(400).json({
        success: false,
        message: 'Query parameter "teamId" is required to evaluate developer compatibility.',
      });
    }

    const team = await fetchTeamById(teamId);
    if (!team) {
      return res.status(404).json({
        success: false,
        message: 'Team not found',
      });
    }

    if (team.leaderId !== requesterId && req.user.role !== 'ADMIN') {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: Only the team leader can evaluate developer compatibility for this team.',
      });
    }

    const cacheKey = `matching:compat:team:${teamId}:user:${targetUserId}`;

    if (!refresh) {
      const cached = await getCache(cacheKey);
      if (cached) {
        return res.status(200).json({
          ...cached,
          cacheHit: true,
          redisAvailable: isRedisAvailable(),
        });
      }
    }

    const [developer, hackathon, ghEvidence] = await Promise.all([
      fetchDeveloperById(targetUserId, req.authHeader),
      fetchHackathonById(team.hackathonId),
      fetchGitHubEvidence(targetUserId),
    ]);

    if (!developer) {
      return res.status(404).json({
        success: false,
        message: 'Developer not found',
      });
    }

    developer.githubEvidence = ghEvidence;

    const compatibility = calculateCompatibility(developer, team, hackathon);

    const payload = {
      success: true,
      teamId: team._id || team.id,
      teamName: team.name,
      developer,
      weights: config.weights,
      ...compatibility,
    };

    await setCache(cacheKey, payload, config.redis.compatibilityTtl);

    return res.status(200).json({
      ...payload,
      cacheHit: false,
      redisAvailable: isRedisAvailable(),
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /matching/mentors
 * Returns all active mentors for directory browsing
 */
export async function listMentors(req, res, next) {
  try {
    const mentors = await fetchMentors(req.authHeader);
    return res.status(200).json({
      success: true,
      count: mentors.length,
      mentors: mentors.map((mentor) => ({
        mentor: {
          id: mentor._id || mentor.id,
          name: mentor.name,
          title: mentor.title || mentor.experience || 'Technical Mentor',
          skills: mentor.skills || [],
          domains: mentor.domains || mentor.preferredDomains || [],
          availability: mentor.availability || 'AVAILABLE',
          bio: mentor.bio || '',
          experience: mentor.experience || '',
        },
        matchScore: 90,
      })),
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /matching/teams/:teamId/mentors
 * Returns ranked mentor recommendations for a team (Part D)
 */
export async function getRecommendedMentors(req, res, next) {
  try {
    const { teamId } = req.params;
    const team = await fetchTeamById(teamId);
    if (!team) {
      return res.status(404).json({ success: false, message: 'Team not found' });
    }

    const [mentors, hackathon] = await Promise.all([
      fetchMentors(req.authHeader),
      fetchHackathonById(team.hackathonId),
    ]);

    const scoredMentors = mentors.map((mentor) => {
      const match = calculateMentorCompatibility(mentor, team, hackathon);
      return {
        mentor: {
          id: mentor._id || mentor.id,
          name: mentor.name,
          title: mentor.title || mentor.experience || 'Technical Mentor',
          skills: mentor.skills || [],
          domains: mentor.domains || mentor.preferredDomains || [],
          availability: mentor.availability || 'AVAILABLE',
          bio: mentor.bio || '',
          experience: mentor.experience || '',
        },
        ...match,
      };
    });

    scoredMentors.sort((a, b) => b.matchScore - a.matchScore);

    return res.status(200).json({
      success: true,
      teamId,
      count: scoredMentors.length,
      mentors: scoredMentors,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /matching/mentor-requests
 * Team requests mentorship from a mentor (Part D)
 */
export async function createMentorRequest(req, res, next) {
  try {
    const { teamId, mentorId, message, domain } = req.body;
    const leaderId = req.user.id;

    if (!teamId || !mentorId) {
      return res.status(400).json({
        success: false,
        message: 'teamId and mentorId are required.',
      });
    }

    const team = await fetchTeamById(teamId);
    if (!team) {
      return res.status(404).json({ success: false, message: 'Team not found' });
    }

    if (team.leaderId !== leaderId && req.user.role !== 'ADMIN') {
      return res.status(403).json({
        success: false,
        message: 'Only the team leader can request a mentor.',
      });
    }

    // Verify mentor exists and has MENTOR role
    const mentors = await fetchMentors(req.authHeader);
    const targetMentor = mentors.find((m) => String(m._id || m.id) === String(mentorId));
    if (!targetMentor) {
      return res.status(400).json({
        success: false,
        message: 'Requested mentor is not a registered or active mentor on HackForge.',
      });
    }

    // Prevent duplicate pending requests for the same team and mentor
    const existing = await MentorRequest.findOne({
      teamId,
      mentorId,
      status: 'PENDING',
    });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'A mentorship request is already pending for this team with this mentor.',
      });
    }

    const request = await MentorRequest.create({
      teamId,
      teamName: team.name || '',
      leaderId,
      mentorId,
      mentorName: targetMentor.name || 'Mentor',
      message: message || '',
      domain: domain || '',
      status: 'PENDING',
    });

    // Kafka event: notify mentor
    await publishEvent('MENTORSHIP_REQUEST_CREATED', {
      teamId,
      teamName: team.name || '',
      actorId: leaderId,
      recipientId: mentorId,
      requestId: request._id,
      mentorId,
      mentorName: targetMentor.name || 'Mentor',
      leaderId,
      message: message || '',
    });

    return res.status(201).json({
      success: true,
      message: 'Mentor request submitted successfully.',
      request,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /matching/mentor-requests
 * Lists mentor requests (supports ?teamId=... or ?mentorId=... or ?requestId=...)
 */
export async function listMentorRequests(req, res, next) {
  try {
    const filter = {};

    // Strict role-based isolation
    if (req.user.role === 'MENTOR') {
      filter.mentorId = req.user.id;
    } else if (req.user.role !== 'ADMIN') {
      filter.$or = [{ leaderId: req.user.id }, { mentorId: req.user.id }];
    }

    if (req.query.teamId) filter.teamId = req.query.teamId;
    if (req.query.status) filter.status = req.query.status.toUpperCase();
    if (req.query.requestId) filter._id = req.query.requestId;
    if (req.query._id) filter._id = req.query._id;

    const requests = await MentorRequest.find(filter).sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: requests.length,
      requests,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /matching/mentor-requests/:requestId
 * Get specific mentor request details
 */
export async function getMentorRequestById(req, res, next) {
  try {
    const { requestId } = req.params;
    const request = await MentorRequest.findById(requestId);
    if (!request) {
      return res.status(404).json({ success: false, message: 'Mentor request not found.' });
    }
    return res.status(200).json({ success: true, request });
  } catch (err) {
    next(err);
  }
}

/**
 * PATCH /matching/mentor-requests/:requestId
 * Mentor or Leader updates request status ('ACCEPTED' | 'REJECTED')
 */
export async function respondMentorRequest(req, res, next) {
  try {
    const { requestId } = req.params;
    const { status } = req.body;

    if (!status || !['ACCEPTED', 'REJECTED'].includes(status.toUpperCase())) {
      return res.status(400).json({
        success: false,
        message: 'Status must be "ACCEPTED" or "REJECTED".',
      });
    }

    const request = await MentorRequest.findById(requestId);
    if (!request) {
      return res.status(404).json({ success: false, message: 'Mentor request not found.' });
    }

    // Role check: only the targeted mentor (or admin) can accept/reject the request
    if (req.user.role !== 'ADMIN' && String(request.mentorId) !== String(req.user.id)) {
      return res.status(403).json({
        success: false,
        message: 'Only the requested mentor can accept or reject this request.',
      });
    }

    request.status = status.toUpperCase();
    await request.save();

    // Kafka event: notify team leader of decision
    await publishEvent(
      request.status === 'ACCEPTED' ? 'MENTORSHIP_REQUEST_ACCEPTED' : 'MENTORSHIP_REQUEST_REJECTED',
      {
        teamId: request.teamId,
        teamName: request.teamName || '',
        actorId: req.user.id,
        recipientId: request.leaderId,
        requestId: request._id,
        mentorId: request.mentorId,
        mentorName: request.mentorName || 'Mentor',
        leaderId: request.leaderId,
      }
    );

    return res.status(200).json({
      success: true,
      message: `Mentor request ${request.status.toLowerCase()} successfully.`,
      request,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /matching/cache/invalidate
 */
export async function invalidateCache(req, res, next) {
  try {
    const { userId, teamId } = req.body;
    let deletedCount = 0;

    if (userId) {
      deletedCount += await deleteCacheByPattern(`matching:dev:${userId}:*`);
      deletedCount += await deleteCacheByPattern(`matching:compat:*user:${userId}*`);
    }

    if (teamId) {
      deletedCount += await deleteCacheByPattern(`matching:team:${teamId}:*`);
      deletedCount += await deleteCacheByPattern(`matching:compat:*team:${teamId}*`);
    }

    if (!userId && !teamId) {
      deletedCount += await deleteCacheByPattern('matching:*');
    }

    return res.status(200).json({
      success: true,
      message: `Matching cache invalidated successfully (${deletedCount} key(s) purged).`,
      deletedCount,
    });
  } catch (err) {
    next(err);
  }
}
