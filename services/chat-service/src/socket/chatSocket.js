import jwt from 'jsonwebtoken';
import http from 'http';
import { config } from '../config/env.js';
import Message from '../models/Message.js';
import { logger } from '../utils/logger.js';
import { checkRoomAccess } from '../controllers/chat.controller.js';
import { getUserDisplayName } from '../utils/userResolver.js';
import { publishEvent } from '../config/kafka.js';

// Helper to verify team membership via HTTP call to team-workspace-service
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

export function initializeSocket(io) {
  // JWT Authentication middleware for Socket.IO
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token || socket.handshake.query?.token;
      if (!token) return next(new Error('Authentication required'));

      const decoded = jwt.verify(token, config.jwtAccessSecret, {
        issuer: config.jwtIssuer,
        audience: config.jwtAudience,
      });

      const resolvedName = await getUserDisplayName(decoded.sub, decoded.name);
      socket.user = { id: decoded.sub, role: decoded.role, name: resolvedName };
      next();
    } catch (err) {
      next(new Error('Invalid or expired token'));
    }
  });

  io.on('connection', (socket) => {
    logger.info(`Socket connected: ${socket.id} (user: ${socket.user.id})`);

    // Join a team room
    socket.on('join_room', async ({ teamId }) => {
      if (!teamId) return socket.emit('error_msg', { message: 'teamId is required' });

      const hasAccess = await checkRoomAccess(teamId, socket.user);
      if (!hasAccess) {
        return socket.emit('error_msg', { message: 'You do not have access to this room' });
      }

      socket.join(teamId);
      socket.teamId = teamId;
      logger.info(`User ${socket.user.id} joined room ${teamId}`);

      // Send a system message to the room
      const systemMsg = {
        teamId,
        senderId: 'SYSTEM',
        senderName: 'System',
        content: `${socket.user.name} joined the chat`,
        type: 'SYSTEM',
      };
      socket.to(teamId).emit('receive_message', systemMsg);
    });

    // Send a message
    socket.on('send_message', async ({ teamId, content }) => {
      if (!teamId || !content) {
        return socket.emit('error_msg', { message: 'teamId and content are required' });
      }

      if (typeof content !== 'string' || content.trim().length === 0) {
        return socket.emit('error_msg', { message: 'Message content cannot be empty' });
      }

      if (content.length > 2000) {
        return socket.emit('error_msg', { message: 'Message too long (max 2000 characters)' });
      }

      // Verify membership for the room
      if (!socket.rooms.has(teamId)) {
        return socket.emit('error_msg', { message: 'You must join the room first' });
      }

      try {
        const senderDisplayName = await getUserDisplayName(socket.user.id, socket.user.name);

        const message = await Message.create({
          teamId,
          senderId: socket.user.id, // Always use authenticated identity
          senderName: senderDisplayName,
          content: content.trim(),
          type: 'TEXT',
        });

        const msgPayload = {
          _id: message._id,
          teamId: message.teamId,
          senderId: message.senderId,
          senderName: message.senderName,
          content: message.content,
          type: message.type,
          createdAt: message.createdAt,
        };

        // Emit to ALL users in the room (including sender)
        io.to(teamId).emit('receive_message', msgPayload);

        // Publish sensible notification event (non-blocking)
        publishEvent('NEW_CHAT_MESSAGE', {
          teamId,
          actorId: socket.user.id,
          recipientId: teamId, // routing recipient
          senderName: senderDisplayName,
          contentSnippet: content.slice(0, 60),
        }).catch(() => {});
      } catch (err) {
        logger.error('Failed to save message:', err);
        socket.emit('error_msg', { message: 'Failed to send message' });
      }
    });

    // Leave a room
    socket.on('leave_room', ({ teamId }) => {
      if (teamId) {
        socket.leave(teamId);
        logger.info(`User ${socket.user.id} left room ${teamId}`);

        socket.to(teamId).emit('receive_message', {
          teamId,
          senderId: 'SYSTEM',
          senderName: 'System',
          content: `${socket.user.name} left the chat`,
          type: 'SYSTEM',
        });
      }
    });

    socket.on('disconnect', () => {
      logger.info(`Socket disconnected: ${socket.id}`);
    });
  });
}
