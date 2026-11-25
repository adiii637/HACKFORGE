import http from 'http';
import Message from '../models/Message.js';
import { config } from '../config/env.js';

/**
 * Verify team membership by calling team-workspace-service.
 */
function checkTeamMembership(teamId, userId) {
  return new Promise((resolve) => {
    try {
      const url = `${config.teamServiceUrl}/teams/${teamId}`;
      const req = http.get(url, (res) => {
        let data = '';
        res.on('data', (chunk) => { data += chunk; });
        res.on('end', () => {
          try {
            const parsed = JSON.parse(data);
            if (parsed.success && parsed.team) {
              const isMember = parsed.team.members.some(m => m.userId === userId);
              resolve(isMember);
            } else {
              resolve(false);
            }
          } catch { resolve(false); }
        });
      });
      req.on('error', () => resolve(false));
      req.setTimeout(3000, () => { req.destroy(); resolve(false); });
    } catch { resolve(false); }
  });
}

/**
 * GET /messages/:teamId
 * Get paginated message history for a team.
 */
export async function getMessages(req, res, next) {
  try {
    const { teamId } = req.params;
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 50));
    const skip = (page - 1) * limit;

    // Verify team membership
    const isMember = await checkTeamMembership(teamId, req.user.id);
    if (!isMember) {
      return res.status(403).json({
        success: false,
        message: 'You are not a member of this team',
      });
    }

    const [messages, total] = await Promise.all([
      Message.find({ teamId })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Message.countDocuments({ teamId }),
    ]);

    return res.json({
      success: true,
      messages,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /rooms
 * Return list of teamIds the user has chat rooms for.
 */
export async function getTeamRooms(req, res, next) {
  try {
    const userId = req.user.id;

    // Get distinct teamIds where the user has sent messages
    const teamIds = await Message.distinct('teamId', { senderId: userId });

    return res.json({
      success: true,
      rooms: teamIds,
    });
  } catch (err) {
    next(err);
  }
}
