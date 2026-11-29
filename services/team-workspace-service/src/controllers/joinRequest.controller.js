import mongoose from 'mongoose';
import JoinRequest from '../models/JoinRequest.js';
import Team from '../models/Team.js';
import { publishEvent } from '../config/kafka.js';

export async function createJoinRequest(req, res, next) {
  try {
    const { id: teamId } = req.params;
    const userId = req.user.id;
    const { message } = req.body;

    // 0. Mentors cannot join teams as normal project members
    if (req.user.role === 'MENTOR') {
      return res.status(403).json({
        success: false,
        message: 'Mentors cannot request to join teams as members. Mentorship is provided via the Mentor Network.',
      });
    }

    const team = await Team.findById(teamId);
    if (!team) {
      return res.status(404).json({ success: false, message: 'Team not found' });
    }

    // 1. User cannot request to join their own team
    if (team.leaderId === userId) {
      return res.status(400).json({
        success: false,
        message: 'You cannot request to join your own team',
      });
    }

    // 2. User cannot join if already a member
    const alreadyMember = team.members.some((m) => m.userId === userId);
    if (alreadyMember) {
      return res.status(400).json({
        success: false,
        message: 'You are already a member of this team',
      });
    }

    // 3. Team must have vacancies
    if (team.vacancies <= 0 || team.status === 'FULL' || team.status === 'CLOSED') {
      return res.status(400).json({
        success: false,
        message: 'This team is not recruiting or is already at maximum capacity',
      });
    }

    // 4. Prevent duplicate pending requests
    const existingPending = await JoinRequest.findOne({
      teamId,
      userId,
      status: 'PENDING',
    });
    if (existingPending) {
      return res.status(409).json({
        success: false,
        message: 'You already have a pending join request for this team',
      });
    }

    const joinRequest = await JoinRequest.create({
      teamId,
      userId,
      message: message || '',
      status: 'PENDING',
    });

    // Notify team leader of new join request
    publishEvent('JOIN_REQUEST_CREATED', {
      teamId: team._id,
      actorId: userId,
      recipientId: team.leaderId,
      teamName: team.name,
      requestId: joinRequest._id,
      message: joinRequest.message,
    });

    return res.status(201).json({
      success: true,
      message: 'Join request submitted successfully',
      joinRequest,
    });
  } catch (err) {
    next(err);
  }
}

export async function getTeamJoinRequests(req, res, next) {
  try {
    const { id: teamId } = req.params;
    const userId = req.user.id;

    const team = await Team.findById(teamId);
    if (!team) {
      return res.status(404).json({ success: false, message: 'Team not found' });
    }

    // Only the leader or admin can view join requests for a team
    if (team.leaderId !== userId && req.user.role !== 'ADMIN') {
      return res.status(403).json({
        success: false,
        message: 'Only the team leader can view join requests for this team',
      });
    }

    const requests = await JoinRequest.find({ teamId })
      .sort({ createdAt: -1 })
      .lean();

    const userIds = requests.map((r) => r.userId).filter(Boolean);
    const objectIds = userIds
      .filter((id) => mongoose.Types.ObjectId.isValid(id))
      .map((id) => new mongoose.Types.ObjectId(id));

    let enrichedRequests = requests;
    if (objectIds.length > 0) {
      try {
        const authDb = mongoose.connection.useDb('hackforge_auth_user');
        const users = await authDb
          .collection('users')
          .find({ _id: { $in: objectIds } })
          .project({ name: 1, email: 1, avatar: 1, role: 1 })
          .toArray();
        const userMap = new Map(users.map((u) => [u._id.toString(), u]));
        enrichedRequests = requests.map((r) => ({
          ...r,
          user: userMap.get(String(r.userId)) || { name: 'Candidate' },
        }));
      } catch (err) {
        console.warn('[team-workspace-service] Join request user population fallback:', err.message);
      }
    }

    return res.status(200).json({
      success: true,
      teamId,
      count: enrichedRequests.length,
      joinRequests: enrichedRequests,
    });
  } catch (err) {
    next(err);
  }
}

export async function getMyJoinRequests(req, res, next) {
  try {
    const userId = req.user.id;

    const requests = await JoinRequest.find({ userId })
      .populate('teamId', 'name hackathonId status vacancies maximumMembers')
      .sort({ createdAt: -1 })
      .lean();

    return res.status(200).json({
      success: true,
      count: requests.length,
      joinRequests: requests,
    });
  } catch (err) {
    next(err);
  }
}

export async function respondToJoinRequest(req, res, next) {
  try {
    const { id: teamId, requestId } = req.params;
    let action = req.body.action || req.body.status;
    const userId = req.user.id;

    if (typeof action === 'string') {
      action = action.trim().toUpperCase();
      if (action === 'ACCEPTED') action = 'ACCEPT';
      if (action === 'REJECTED') action = 'REJECT';
    }

    if (!['ACCEPT', 'REJECT'].includes(action)) {
      return res.status(400).json({
        success: false,
        message: 'Action must be either "ACCEPT" or "REJECT"',
      });
    }

    const team = await Team.findById(teamId);
    if (!team) {
      return res.status(404).json({ success: false, message: 'Team not found' });
    }

    // Leader only
    if (team.leaderId !== userId && req.user.role !== 'ADMIN') {
      return res.status(403).json({
        success: false,
        message: 'Only the team leader can accept or reject join requests',
      });
    }

    const joinRequest = await JoinRequest.findOne({ _id: requestId, teamId });
    if (!joinRequest) {
      return res.status(404).json({ success: false, message: 'Join request not found' });
    }

    if (joinRequest.status !== 'PENDING') {
      return res.status(400).json({
        success: false,
        message: `Join request is already ${joinRequest.status}`,
      });
    }

    if (action.toUpperCase() === 'REJECT') {
      joinRequest.status = 'REJECTED';
      await joinRequest.save();

      publishEvent('JOIN_REQUEST_REJECTED', {
        teamId: team._id,
        actorId: userId,
        recipientId: joinRequest.userId,
        teamName: team.name,
        requestId: joinRequest._id,
      });

      return res.status(200).json({
        success: true,
        message: 'Join request rejected',
        joinRequest,
      });
    }

    // Action is ACCEPT: Check capacity atomically
    if (team.vacancies <= 0 || team.members.length >= team.maximumMembers) {
      return res.status(400).json({
        success: false,
        message: 'Cannot accept: team is already at full capacity',
      });
    }

    // Check if user somehow already joined
    const alreadyMember = team.members.some((m) => m.userId === joinRequest.userId);
    if (alreadyMember) {
      joinRequest.status = 'ACCEPTED';
      await joinRequest.save();
      return res.status(200).json({
        success: true,
        message: 'User is already a member',
        joinRequest,
      });
    }

    // Atomically add member
    team.members.push({
      userId: joinRequest.userId,
      role: 'MEMBER',
      joinedAt: new Date(),
    });
    await team.save(); // pre-save recomputes vacancies and status

    joinRequest.status = 'ACCEPTED';
    await joinRequest.save();

    publishEvent('JOIN_REQUEST_ACCEPTED', {
      teamId: team._id,
      actorId: userId,
      recipientId: joinRequest.userId,
      teamName: team.name,
      requestId: joinRequest._id,
    });

    return res.status(200).json({
      success: true,
      message: 'Join request accepted and member added to team',
      joinRequest,
      team,
    });
  } catch (err) {
    next(err);
  }
}

export async function cancelJoinRequest(req, res, next) {
  try {
    const { id: teamId, requestId } = req.params;
    const userId = req.user.id;

    const joinRequest = await JoinRequest.findOne({
      _id: requestId,
      teamId,
      userId,
    });

    if (!joinRequest) {
      return res.status(404).json({
        success: false,
        message: 'Pending join request not found for this user',
      });
    }

    if (joinRequest.status !== 'PENDING') {
      return res.status(400).json({
        success: false,
        message: `Cannot cancel: request is already ${joinRequest.status}`,
      });
    }

    joinRequest.status = 'CANCELLED';
    await joinRequest.save();

    return res.status(200).json({
      success: true,
      message: 'Join request cancelled successfully',
      joinRequest,
    });
  } catch (err) {
    next(err);
  }
}
