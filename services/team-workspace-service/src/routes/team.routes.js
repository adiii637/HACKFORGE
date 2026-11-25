import { Router } from 'express';
import {
  createTeam,
  listTeams,
  getTeamById,
  getMyTeams,
  getTeamsByHackathon,
  updateTeam,
  deleteTeam,
  leaveTeam,
} from '../controllers/team.controller.js';
import {
  createJoinRequest,
  getTeamJoinRequests,
  getMyJoinRequests,
  respondToJoinRequest,
  cancelJoinRequest,
} from '../controllers/joinRequest.controller.js';
import {
  createInvitation,
  getMyInvitations,
  respondToInvitation,
} from '../controllers/invitation.controller.js';
import { authenticate } from '../middleware/authenticate.js';

const router = Router();

// ─── Public Team Discovery ────────────────────────────────────────────────────
router.get('/', listTeams);
router.get('/hackathon/:hackathonId', getTeamsByHackathon);

// ─── User-Specific Routes (Registered BEFORE /:id to prevent ID collisions) ───
router.get('/my', authenticate, getMyTeams);
router.get('/join-requests/me', authenticate, getMyJoinRequests);
router.get('/invitations/me', authenticate, getMyInvitations);

// ─── Team Core CRUD ───────────────────────────────────────────────────────────
router.post('/', authenticate, createTeam);
router.get('/:id', getTeamById);
router.patch('/:id', authenticate, updateTeam);
router.delete('/:id', authenticate, deleteTeam);
router.post('/:id/leave', authenticate, leaveTeam);

// ─── Join Requests Workflow ───────────────────────────────────────────────────
router.post('/:id/join-requests', authenticate, createJoinRequest);
router.get('/:id/join-requests', authenticate, getTeamJoinRequests);
router.patch('/:id/join-requests/:requestId', authenticate, respondToJoinRequest);
router.delete('/:id/join-requests/:requestId', authenticate, cancelJoinRequest);

// ─── Team Invitations Workflow ────────────────────────────────────────────────
router.post('/:id/invitations', authenticate, createInvitation);
router.patch('/invitations/:invitationId', authenticate, respondToInvitation);

export default router;
