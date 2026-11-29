import http from 'http';
import Message from '../models/Message.js';
import { config } from '../config/env.js';
import { getUserDisplayName } from '../utils/userResolver.js';
import { publishEvent } from '../config/kafka.js';

/**
 * Verify team membership by calling team-workspace-service.
 */
export function checkTeamMembership(teamId, userId) {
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
 * Verify access to a room (team room or mentor room).
 */
export async function checkRoomAccess(teamId, user) {
  if (!teamId || !user) return false;
  const userId = user.id || user.sub;
  if (user.role === 'ADMIN') return true;

  if (teamId.startsWith('mentor_')) {
    const requestId = teamId.replace('mentor_', '');
    try {
      const matchUrl = `${config.matchingServiceUrl}/matching/mentor-requests/${requestId}`;
      const requestData = await new Promise((resolve) => {
        const req = http.get(matchUrl, (res) => {
          let data = '';
          res.on('data', (chunk) => { data += chunk; });
          res.on('end', () => {
            try {
              const parsed = JSON.parse(data);
              resolve(parsed.success ? parsed.request : null);
            } catch { resolve(null); }
          });
        });
        req.on('error', () => resolve(null));
        req.setTimeout(3000, () => { req.destroy(); resolve(null); });
      });

      if (requestData && requestData.status === 'ACCEPTED') {
        if (
          String(requestData.mentorId) === String(userId) ||
          String(requestData.leaderId) === String(userId)
        ) {
          return true;
        }
        if (requestData.teamId) {
          const isMember = await checkTeamMembership(requestData.teamId, userId);
          if (isMember) return true;
        }
        return false;
      }
      return false;
    } catch {
      return false;
    }
  }

  return checkTeamMembership(teamId, userId);
}

/**
 * GET /messages/:teamId
 * Get paginated message history for a team or mentor room.
 */
export async function getMessages(req, res, next) {
  try {
    const { teamId } = req.params;
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 50));
    const skip = (page - 1) * limit;

    // Verify room access
    const hasAccess = await checkRoomAccess(teamId, req.user);
    if (!hasAccess) {
      return res.status(403).json({
        success: false,
        message: 'You do not have access to this conversation',
      });
    }

    const [rawMessages, total] = await Promise.all([
      Message.find({ teamId })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Message.countDocuments({ teamId }),
    ]);

    // Populate actual user display names for any generic entries
    const messages = await Promise.all(
      rawMessages.map(async (msg) => {
        if (!msg.senderName || msg.senderName === 'User' || msg.senderName === 'Anonymous') {
          const resolved = await getUserDisplayName(msg.senderId, msg.senderName);
          if (resolved && resolved !== 'User') {
            msg.senderName = resolved;
          }
        }
        return msg;
      })
    );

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
 * POST /messages/:teamId
 * Send a message via REST
 */
export async function sendMessage(req, res, next) {
  try {
    const { teamId } = req.params;
    const { content, type = 'TEXT' } = req.body;

    if (!content || typeof content !== 'string' || !content.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Message content cannot be empty',
      });
    }

    if (content.length > 2000) {
      return res.status(400).json({
        success: false,
        message: 'Message exceeds 2000 characters',
      });
    }

    const hasAccess = await checkRoomAccess(teamId, req.user);
    if (!hasAccess) {
      return res.status(403).json({
        success: false,
        message: 'You do not have access to this conversation',
      });
    }

    const senderDisplayName = await getUserDisplayName(req.user.id, req.user.name);

    const message = await Message.create({
      teamId,
      senderId: req.user.id,
      senderName: senderDisplayName,
      content: content.trim(),
      type,
    });

    return res.status(201).json({
      success: true,
      message,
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
