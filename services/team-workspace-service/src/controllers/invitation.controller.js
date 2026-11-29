import TeamInvitation from '../models/TeamInvitation.js';
import Team from '../models/Team.js';
import { publishEvent } from '../config/kafka.js';
import { config } from '../config/env.js';

export async function createInvitation(req, res, next) {
  try {
    const { id: teamId } = req.params;
    const inviterId = req.user.id;
    const { message } = req.body;
    const inviteeId = req.body.inviteeId || req.body.userId;

    if (!inviteeId) {
      return res.status(400).json({ success: false, message: 'inviteeId is required' });
    }

    if (inviterId === inviteeId) {
      return res.status(400).json({ success: false, message: 'Cannot invite yourself to your team' });
    }

    // Role separation: Verify target user is not a mentor
    try {
      const authHeader = req.headers.authorization;
      const userRes = await fetch(`${config.authServiceUrl}/users/${inviteeId}`, {
        headers: authHeader ? { Authorization: authHeader } : {},
      });
      if (userRes.ok) {
        const userData = await userRes.json();
        const userRole = userData.user?.role || userData.developer?.role || userData.role;
        if (userRole === 'MENTOR') {
          return res.status(400).json({
            success: false,
            message: 'Mentors cannot be invited to join a project team as members. Please request mentorship via the Mentor Network.',
          });
        }
      }
    } catch {}

    const team = await Team.findById(teamId);
    if (!team) {
      return res.status(404).json({ success: false, message: 'Team not found' });
    }

    // Only leader can invite
    if (team.leaderId !== inviterId && req.user.role !== 'ADMIN') {
      return res.status(403).json({
        success: false,
        message: 'Only the team leader can send team invitations',
      });
    }

    // Check capacity
    if (team.vacancies <= 0 || team.members.length >= team.maximumMembers) {
      return res.status(400).json({
        success: false,
        message: 'Cannot invite: team is already full',
      });
    }

    // Check already member
    const alreadyMember = team.members.some((m) => m.userId === inviteeId);
    if (alreadyMember) {
      return res.status(400).json({
        success: false,
        message: 'User is already a member of this team',
      });
    }

    // Check existing pending invitation
    const existing = await TeamInvitation.findOne({
      teamId,
      inviteeId,
      status: 'PENDING',
    });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'A pending invitation already exists for this user',
      });
    }

    const invitation = await TeamInvitation.create({
      teamId,
      inviterId,
      inviteeId,
      message: message || '',
      status: 'PENDING',
    });

    publishEvent('TEAM_INVITATION_CREATED', {
      teamId: team._id,
      actorId: inviterId,
      recipientId: inviteeId,
      teamName: team.name,
      invitationId: invitation._id,
      message: invitation.message,
    });

    return res.status(201).json({
      success: true,
      message: 'Invitation sent successfully',
      invitation,
    });
  } catch (err) {
    next(err);
  }
}

export async function getMyInvitations(req, res, next) {
  try {
    const userId = req.user.id;

    const invitations = await TeamInvitation.find({
      inviteeId: userId,
      status: 'PENDING',
    })
      .populate('teamId', 'name hackathonId description requiredSkills vacancies')
      .sort({ createdAt: -1 })
      .lean();

    return res.status(200).json({
      success: true,
      count: invitations.length,
      invitations,
    });
  } catch (err) {
    next(err);
  }
}

export async function respondToInvitation(req, res, next) {
  try {
    const { invitationId } = req.params;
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
        message: 'Action must be "ACCEPT" or "REJECT"',
      });
    }

    const invitation = await TeamInvitation.findById(invitationId);
    if (!invitation) {
      return res.status(404).json({ success: false, message: 'Invitation not found' });
    }

    // Only the invited user can accept/reject
    if (invitation.inviteeId !== userId) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to respond to this invitation',
      });
    }

    if (action === 'ACCEPT' && req.user.role === 'MENTOR') {
      return res.status(403).json({
        success: false,
        message: 'Mentors cannot join teams as members.',
      });
    }

    if (invitation.status !== 'PENDING') {
      return res.status(400).json({
        success: false,
        message: `Invitation has already been ${invitation.status}`,
      });
    }

    if (action === 'REJECT') {
      invitation.status = 'REJECTED';
      await invitation.save();
      return res.status(200).json({
        success: true,
        message: 'Invitation rejected',
        invitation,
      });
    }

    // ACCEPT: Check team still has vacancies
    const team = await Team.findById(invitation.teamId);
    if (!team) {
      return res.status(404).json({ success: false, message: 'Team no longer exists' });
    }

    if (team.vacancies <= 0 || team.members.length >= team.maximumMembers) {
      return res.status(400).json({
        success: false,
        message: 'Cannot accept invitation: team is now full',
      });
    }

    const alreadyMember = team.members.some((m) => m.userId === userId);
    if (!alreadyMember) {
      team.members.push({
        userId,
        role: 'MEMBER',
        joinedAt: new Date(),
      });
      await team.save();
    }

    invitation.status = 'ACCEPTED';
    await invitation.save();

    return res.status(200).json({
      success: true,
      message: 'Invitation accepted and joined team',
      invitation,
      team,
    });
  } catch (err) {
    next(err);
  }
}
