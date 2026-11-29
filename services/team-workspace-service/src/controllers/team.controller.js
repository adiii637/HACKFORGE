import http from 'http';
import mongoose from 'mongoose';
import Team from '../models/Team.js';
import { config } from '../config/env.js';
import { publishEvent } from '../config/kafka.js';

/**
 * Enriches team members and leader with user profile details (name, email, avatar, role, skills)
 * queried from the hackforge_auth_user database.
 */
async function populateTeamMembers(team) {
  if (!team || !Array.isArray(team.members) || team.members.length === 0) {
    return team;
  }
  try {
    const userIds = team.members.map((m) => m.userId).filter(Boolean);
    if (team.leaderId) userIds.push(team.leaderId);

    const objectIds = userIds
      .filter((id) => mongoose.Types.ObjectId.isValid(id))
      .map((id) => new mongoose.Types.ObjectId(id));

    if (objectIds.length > 0) {
      const authDb = mongoose.connection.useDb('hackforge_auth_user');
      const users = await authDb
        .collection('users')
        .find({ _id: { $in: objectIds } })
        .project({ name: 1, email: 1, avatar: 1, role: 1, skills: 1, availability: 1 })
        .toArray();

      const userMap = new Map();
      for (const u of users) {
        userMap.set(u._id.toString(), {
          id: u._id.toString(),
          _id: u._id.toString(),
          name: u.name,
          email: u.email,
          avatar: u.avatar || '',
          role: u.role || 'USER',
          skills: u.skills || [],
          availability: u.availability || 'AVAILABLE',
        });
      }

      team.members = team.members.map((m) => {
        const u = userMap.get(String(m.userId));
        return {
          ...m,
          user: u || { id: m.userId, _id: m.userId, name: 'Developer', email: '', role: m.role },
        };
      });

      if (team.leaderId && userMap.has(String(team.leaderId))) {
        team.leader = userMap.get(String(team.leaderId));
      }
    }
  } catch (err) {
    console.warn('[team-workspace-service] Member profile population fallback:', err.message);
  }
  return team;
}

// Helper to verify hackathon existence via Hackathon microservice HTTP API
async function verifyHackathonExists(hackathonId) {
  return new Promise((resolve) => {
    try {
      const url = `${config.hackathonServiceUrl}/hackathons/${hackathonId}`;
      const req = http.get(url, (res) => {
        resolve(res.statusCode === 200);
      });
      req.on('error', () => {
        // Fallback: if hackathon service is offline or unrouted, allow valid id so service remains resilient
        resolve(true);
      });
      req.setTimeout(2000, () => {
        req.destroy();
        resolve(true);
      });
    } catch {
      resolve(true);
    }
  });
}

export async function createTeam(req, res, next) {
  try {
    const { name, description, hackathonId, requiredSkills, maximumMembers } = req.body;
    const leaderId = req.user.id;

    if (!name || !hackathonId) {
      return res.status(400).json({
        success: false,
        message: 'Team name and hackathonId are required',
      });
    }

    // Verify hackathon exists
    const hackathonValid = await verifyHackathonExists(hackathonId);
    if (!hackathonValid) {
      return res.status(404).json({
        success: false,
        message: `Hackathon with ID "${hackathonId}" does not exist`,
      });
    }

    const maxMembers = Math.min(10, Math.max(2, parseInt(maximumMembers || '4', 10)));

    // Automatically make leader the first member
    const team = new Team({
      name: name.trim(),
      description: description || '',
      hackathonId,
      leaderId,
      members: [
        {
          userId: leaderId,
          role: 'LEADER',
          joinedAt: new Date(),
        },
      ],
      requiredSkills: requiredSkills || [],
      maximumMembers: maxMembers,
      vacancies: maxMembers - 1,
      status: 'RECRUITING',
    });

    await team.save();

    // Event-driven publish (after successful DB write)
    publishEvent('TEAM_CREATED', {
      teamId: team._id,
      actorId: leaderId,
      recipientId: leaderId,
      teamName: team.name,
    });

    return res.status(201).json({
      success: true,
      message: 'Team created successfully',
      team,
    });
  } catch (err) {
    next(err);
  }
}

export async function listTeams(req, res, next) {
  try {
    const page = Math.max(1, parseInt(req.query.page || '1', 10));
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit || '50', 10)));
    const skip = (page - 1) * limit;

    const filter = {};

    if (req.query.hackathonId) {
      filter.hackathonId = req.query.hackathonId;
    }
    if (req.query.status) {
      filter.status = req.query.status.toUpperCase();
    } else {
      // By default in team discovery, exclude closed teams and prioritize recruiting teams
      filter.status = { $ne: 'CLOSED' };
    }
    if (req.query.skill) {
      filter.requiredSkills = { $in: [new RegExp(`^${req.query.skill.trim()}$`, 'i')] };
    }
    if (req.query.q) {
      const q = req.query.q.trim();
      const regex = new RegExp(q, 'i');
      filter.$or = [
        { name: regex },
        { description: regex },
        { requiredSkills: { $in: [regex] } },
      ];
    }

    const [teams, total] = await Promise.all([
      Team.find(filter)
        .sort({ status: -1, createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Team.countDocuments(filter),
    ]);

    const enrichedTeams = await Promise.all(teams.map((t) => populateTeamMembers(t)));

    return res.status(200).json({
      success: true,
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 1,
      count: enrichedTeams.length,
      teams: enrichedTeams,
    });
  } catch (err) {
    next(err);
  }
}

export async function getTeamById(req, res, next) {
  try {
    const { id } = req.params;
    if (!id || !id.match(/^[0-9a-fA-F]{24}$/)) {
      return next();
    }

    const team = await Team.findById(id).lean();
    if (!team) {
      return res.status(404).json({ success: false, message: 'Team not found' });
    }

    const enrichedTeam = await populateTeamMembers(team);

    return res.status(200).json({
      success: true,
      team: enrichedTeam,
    });
  } catch (err) {
    next(err);
  }
}

export async function getMyTeams(req, res, next) {
  try {
    const userId = req.user.id;
    const teams = await Team.find({ 'members.userId': userId })
      .sort({ createdAt: -1 })
      .lean();

    const enrichedTeams = await Promise.all(teams.map((t) => populateTeamMembers(t)));

    return res.status(200).json({
      success: true,
      count: enrichedTeams.length,
      teams: enrichedTeams,
    });
  } catch (err) {
    next(err);
  }
}

export async function getTeamsByHackathon(req, res, next) {
  try {
    const { hackathonId } = req.params;
    const teams = await Team.find({ hackathonId })
      .sort({ status: 1, vacancies: -1, createdAt: -1 })
      .lean();

    const enrichedTeams = await Promise.all(teams.map((t) => populateTeamMembers(t)));

    return res.status(200).json({
      success: true,
      hackathonId,
      count: enrichedTeams.length,
      teams: enrichedTeams,
    });
  } catch (err) {
    next(err);
  }
}

export async function updateTeam(req, res, next) {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const team = await Team.findById(id);
    if (!team) {
      return res.status(404).json({ success: false, message: 'Team not found' });
    }

    if (team.leaderId !== userId && req.user.role !== 'ADMIN') {
      return res.status(403).json({
        success: false,
        message: 'Only the team leader can update team details',
      });
    }

    const { name, description, requiredSkills, maximumMembers, status } = req.body;

    if (name) team.name = name.trim();
    if (description !== undefined) team.description = description.trim();
    if (requiredSkills) team.requiredSkills = requiredSkills;
    if (maximumMembers) {
      const parsedMax = parseInt(maximumMembers, 10);
      if (parsedMax < team.members.length) {
        return res.status(400).json({
          success: false,
          message: `Maximum members cannot be less than current member count (${team.members.length})`,
        });
      }
      team.maximumMembers = parsedMax;
    }
    if (status && ['RECRUITING', 'FULL', 'CLOSED'].includes(status.toUpperCase())) {
      team.status = status.toUpperCase();
    }

    await team.save();

    return res.status(200).json({
      success: true,
      message: 'Team updated successfully',
      team,
    });
  } catch (err) {
    next(err);
  }
}

export async function deleteTeam(req, res, next) {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const team = await Team.findById(id);
    if (!team) {
      return res.status(404).json({ success: false, message: 'Team not found' });
    }

    if (team.leaderId !== userId && req.user.role !== 'ADMIN') {
      return res.status(403).json({
        success: false,
        message: 'Only the team leader can delete this team',
      });
    }

    await Team.findByIdAndDelete(id);

    return res.status(200).json({
      success: true,
      message: 'Team deleted successfully',
      teamId: id,
    });
  } catch (err) {
    next(err);
  }
}

export async function leaveTeam(req, res, next) {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const team = await Team.findById(id);
    if (!team) {
      return res.status(404).json({ success: false, message: 'Team not found' });
    }

    const isMember = team.members.some((m) => m.userId === userId);
    if (!isMember) {
      return res.status(400).json({
        success: false,
        message: 'You are not a member of this team',
      });
    }

    // Leader cannot leave without transferring leadership
    if (team.leaderId === userId) {
      if (team.members.length > 1) {
        return res.status(400).json({
          success: false,
          message: 'Leader cannot leave without transferring leadership to another member or disbanding the team',
        });
      } else {
        // Only member is the leader -> disbanding team
        await Team.findByIdAndDelete(id);
        return res.status(200).json({
          success: true,
          message: 'Team disbanded as the sole member and leader left',
        });
      }
    }

    // Remove member and recompute vacancies
    team.members = team.members.filter((m) => m.userId !== userId);
    await team.save();

    return res.status(200).json({
      success: true,
      message: 'Successfully left the team',
      team,
    });
  } catch (err) {
    next(err);
  }
}
